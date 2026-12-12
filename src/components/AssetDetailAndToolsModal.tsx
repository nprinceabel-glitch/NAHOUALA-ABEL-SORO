import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import {
  X,
  Package,
  Wrench,
  ArrowRightLeft,
  Award,
  Printer,
  Download,
  CheckCircle2,
  Plus,
  Cross,
  QrCode,
  ShieldCheck,
  MapPin,
  UserCheck,
  Calendar,
  HeartHandshake,
  Building2,
  AlertTriangle,
  FileSignature,
  ArrowLeft,
  Clock,
  Infinity as InfinityIcon,
  KeyRound,
  FileText,
} from 'lucide-react';
import {
  ChurchAsset,
  ChurchConfig,
  AssetMaintenanceRecord,
  AssetLoanRecord,
  AssetCondition,
  AssetExitReasonCategory,
  AssetAcquisitionMode,
  Member,
} from '../types';
import { formatCurrency, formatDate } from '../lib/formatters';
import { SignatureService } from '../services/signatureService';

export type AssetToolModalMode =
  | 'detail'
  | 'donation_certificate'
  | 'disposition_certificate'
  | 'qr_labels'
  | 'exit_slip';

const isExternalDisposition = (mode: AssetAcquisitionMode) =>
  mode === 'pret_determine' ||
  mode === 'pret_indetermine' ||
  mode === 'location' ||
  mode === 'autre_mise_a_disposition';

const RENTAL_PERIOD_LABELS: Record<string, string> = {
  jour: 'par jour',
  semaine: 'par semaine',
  mois: 'par mois',
  trimestre: 'par trimestre',
  annee: 'par an',
  evenement: 'par événement / campagne',
};

interface AssetDetailAndToolsModalProps {
  isOpen: boolean;
  mode: AssetToolModalMode;
  initialTab?: 'overview' | 'maintenance' | 'loan';
  initialLoanForSlip?: AssetLoanRecord | null;
  onClose: () => void;
  config: ChurchConfig;
  asset: ChurchAsset | null;
  members?: Member[];
  assetsForLabels?: ChurchAsset[];
  canManageAssets?: boolean;
  onUpdateAsset: (updated: ChurchAsset) => void;
  onEditAsset?: (asset: ChurchAsset) => void;
}

const CONDITION_LABELS: Record<AssetCondition, string> = {
  neuf: 'Neuf',
  bon: 'Bon état',
  a_reviser: 'À réviser',
  en_panne: 'En panne',
  reforme: 'Réformé / Cédé',
};

const EXIT_REASON_CATEGORIES: AssetExitReasonCategory[] = [
  'Croisade d’évangélisation',
  'Culte en plein air / Annexe',
  'Réunion de cellule',
  'Séminaire / Retraite',
  'Mariage / Obsèques / Cérémonie',
  'Prêt fraternel à une église',
  'Maintenance / Réparation externe',
  'Autre sortie',
];

export const AssetDetailAndToolsModal: React.FC<AssetDetailAndToolsModalProps> = ({
  isOpen,
  mode,
  initialTab = 'overview',
  initialLoanForSlip = null,
  onClose,
  config,
  asset,
  members = [],
  assetsForLabels = [],
  canManageAssets = true,
  onUpdateAsset,
  onEditAsset,
}) => {
  const [detailTab, setDetailTab] = useState<'overview' | 'maintenance' | 'loan'>(initialTab);
  const [slipPreviewLoan, setSlipPreviewLoan] = useState<AssetLoanRecord | null>(initialLoanForSlip);

  // Maintenance form state
  const [maintDate, setMaintDate] = useState(new Date().toISOString().slice(0, 10));
  const [maintType, setMaintType] = useState<'entretien' | 'reparation' | 'controle'>('entretien');
  const [maintDesc, setMaintDesc] = useState('');
  const [maintCost, setMaintCost] = useState('');
  const [maintTech, setMaintTech] = useState('');

  // Exit / Loan form state
  const [selectedBorrowerMemberId, setSelectedBorrowerMemberId] = useState('');
  const [borrowerName, setBorrowerName] = useState('');
  const [borrowerPhone, setBorrowerPhone] = useState('');
  const [borrowerDept, setBorrowerDept] = useState('');
  const [reasonCategory, setReasonCategory] = useState<AssetExitReasonCategory>('Croisade d’évangélisation');
  const [exitReason, setExitReason] = useState('');
  const [destinationLocation, setDestinationLocation] = useState('');
  const [quantityLoaned, setQuantityLoaned] = useState('1');
  const [borrowedAt, setBorrowedAt] = useState(new Date().toISOString().slice(0, 10));
  const [expectedReturnDate, setExpectedReturnDate] = useState('');
  const [conditionBefore, setConditionBefore] = useState<AssetCondition>('bon');
  const [authorizedBy, setAuthorizedBy] = useState(config.leadPastor || '');
  const [loanNotes, setLoanNotes] = useState('');
  const [openSlipAfterSave, setOpenSlipAfterSave] = useState(false);

  // Return inspection form state
  const [isReturnFormOpen, setIsReturnFormOpen] = useState(false);
  const [returnedAt, setReturnedAt] = useState(new Date().toISOString().slice(0, 10));
  const [returnCondition, setReturnCondition] = useState<AssetCondition>('bon');
  const [receivedBy, setReceivedBy] = useState('');
  const [returnNotes, setReturnNotes] = useState('');
  const [syncAssetCondition, setSyncAssetCondition] = useState(true);
  const [createMaintenanceOnReturn, setCreateMaintenanceOnReturn] = useState(true);

  // QR codes cache by assetId
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const printableAreaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDetailTab(initialTab);
    setSlipPreviewLoan(mode === 'exit_slip' ? (initialLoanForSlip || asset?.activeLoan || null) : null);
    setIsReturnFormOpen(false);
    if (asset) {
      setConditionBefore(asset.condition);
      setReturnCondition(asset.activeLoan?.conditionBefore || asset.condition);
      setReceivedBy(asset.responsiblePerson || config.leadPastor || 'Administration');
      setQuantityLoaned(String(asset.quantity > 1 ? 1 : asset.quantity || 1));
      setAuthorizedBy(config.leadPastor || '');
      setBorrowedAt(new Date().toISOString().slice(0, 10));
      setReturnedAt(new Date().toISOString().slice(0, 10));
    }
  }, [isOpen, asset?.id, mode, initialTab, initialLoanForSlip, config.leadPastor]);

  useEffect(() => {
    if (!isOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const targets =
      mode === 'qr_labels' ? assetsForLabels : asset ? [asset] : [];
    if (targets.length === 0) return;

    let cancelled = false;
    Promise.all(
      targets.map(async (item) => {
        const payload = JSON.stringify({
          app: 'GES-E-PRO',
          type: 'CHURCH_ASSET',
          code: item.inventoryCode,
          name: item.name,
          origin: item.acquisitionMode,
          date: item.acquisitionDate,
          church: config.acronym || config.churchName,
        });
        try {
          const url = await QRCode.toDataURL(payload, { width: 150, margin: 1 });
          return [item.id, url] as const;
        } catch {
          return [item.id, ''] as const;
        }
      })
    ).then((entries) => {
      if (cancelled) return;
      const next: Record<string, string> = {};
      for (const [id, url] of entries) {
        if (url) next[id] = url;
      }
      setQrMap(next);
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, mode, asset, assetsForLabels, config.acronym, config.churchName]);

  if (!isOpen) return null;
  if (mode !== 'qr_labels' && !asset) return null;

  const handleAddMaintenance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!asset || !maintDesc.trim()) return;
    const newEntry: AssetMaintenanceRecord = {
      id: `maint-${Date.now()}`,
      date: maintDate,
      type: maintType,
      description: maintDesc.trim(),
      cost: Math.max(0, Number(maintCost) || 0),
      performedBy: maintTech.trim() || undefined,
    };
    onUpdateAsset({
      ...asset,
      maintenanceLogs: [newEntry, ...(asset.maintenanceLogs || [])],
    });
    setMaintDesc('');
    setMaintCost('');
    setMaintTech('');
  };

  const handleSelectBorrowerMember = (memberId: string) => {
    setSelectedBorrowerMemberId(memberId);
    const m = members.find((item) => item.id === memberId);
    if (m) {
      setBorrowerName(`${m.firstName} ${m.lastName}`);
      setBorrowerPhone(m.phone || '');
      setBorrowerDept(m.department || m.cellGroup || '');
    }
  };

  const handleLendAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!asset || !borrowerName.trim() || !exitReason.trim()) return;
    const qtyMax = Math.max(1, asset.quantity || 1);
    const qtyOut = Math.min(qtyMax, Math.max(1, Number(quantityLoaned) || 1));
    const seq = ((asset.loanHistory || []).length + 1).toString().padStart(2, '0');
    const slipNumber = `BON-${new Date().getFullYear()}-${asset.inventoryCode.split('-').pop() || '01'}-${seq}`;

    const loan: AssetLoanRecord = {
      id: `loan-${Date.now()}`,
      slipNumber,
      borrowerName: borrowerName.trim(),
      borrowerMemberId: selectedBorrowerMemberId || undefined,
      borrowerPhone: borrowerPhone.trim() || undefined,
      departmentOrCell: borrowerDept.trim() || undefined,
      reasonCategory,
      exitReason: exitReason.trim(),
      destinationLocation: destinationLocation.trim() || undefined,
      quantityLoaned: qtyOut,
      borrowedAt: borrowedAt || new Date().toISOString().slice(0, 10),
      expectedReturnDate: expectedReturnDate || undefined,
      conditionBefore,
      authorizedBy: authorizedBy.trim() || undefined,
      notes: loanNotes.trim() || undefined,
    };
    onUpdateAsset({
      ...asset,
      activeLoan: loan,
      loanHistory: [loan, ...(asset.loanHistory || [])],
    });
    setSelectedBorrowerMemberId('');
    setBorrowerName('');
    setBorrowerPhone('');
    setBorrowerDept('');
    setExitReason('');
    setDestinationLocation('');
    setExpectedReturnDate('');
    setLoanNotes('');

    if (openSlipAfterSave) {
      setSlipPreviewLoan(loan);
      setOpenSlipAfterSave(false);
    }
  };

  const handleConfirmReturnLoan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!asset || !asset.activeLoan) return;
    const effectiveReturnDate = returnedAt || new Date().toISOString().slice(0, 10);
    const closedLoan: AssetLoanRecord = {
      ...asset.activeLoan,
      returnedAt: effectiveReturnDate,
      returnCondition,
      returnNotes: returnNotes.trim() || undefined,
      receivedBy: receivedBy.trim() || undefined,
    };
    const updatedHistory = (asset.loanHistory || []).map((l) =>
      l.id === closedLoan.id ? closedLoan : l
    );

    const needsAttention =
      returnCondition === 'a_reviser' || returnCondition === 'en_panne';
    let nextMaintenanceLogs = asset.maintenanceLogs || [];
    if (needsAttention && createMaintenanceOnReturn) {
      const autoLog: AssetMaintenanceRecord = {
        id: `maint-${Date.now()}`,
        date: effectiveReturnDate,
        type: returnCondition === 'en_panne' ? 'reparation' : 'controle',
        description: `Constat au retour de sortie (${
          closedLoan.exitReason || closedLoan.reasonCategory || 'Utilisation externe'
        } — ${closedLoan.borrowerName}) : état « ${
          CONDITION_LABELS[returnCondition]
        } »${returnNotes.trim() ? ` · ${returnNotes.trim()}` : ''}`,
        cost: 0,
        performedBy: receivedBy.trim() || 'Contrôle Retour Patrimoine',
      };
      nextMaintenanceLogs = [autoLog, ...nextMaintenanceLogs];
    }

    onUpdateAsset({
      ...asset,
      condition: syncAssetCondition ? returnCondition : asset.condition,
      activeLoan: null,
      loanHistory: updatedHistory,
      maintenanceLogs: nextMaintenanceLogs,
    });

    setIsReturnFormOpen(false);
    setReturnNotes('');
  };

  const handlePrintStandaloneHtml = (title: string) => {
    if (!printableAreaRef.current) return;
    const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <title>${title} - ${config.churchName}</title>
  <style>
    @page { size: A4 portrait; margin: 10mm; }
    * { box-sizing: border-box; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }
    body { margin: 0; padding: 16px; background: #f1f5f9; color: #0f172a; }
    .toolbar { max-width: 210mm; margin: 0 auto 14px; background: #0f172a; color: #fff; padding: 12px 16px; border-radius: 10px; display: flex; justify-content: space-between; align-items: center; }
    .toolbar button { background: #f59e0b; color: #0f172a; border: none; padding: 8px 16px; border-radius: 8px; font-weight: 800; cursor: pointer; }
    .sheet { max-width: 210mm; margin: 0 auto; background: #fff; padding: 16mm; border-radius: 8px; box-shadow: 0 8px 24px rgba(0,0,0,0.12); }
    .labels-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none !important; }
      .sheet { box-shadow: none; padding: 4mm; width: 100%; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <strong>${config.churchName} — ${title}</strong>
    <button onclick="window.print()">Imprimer / Enregistrer PDF</button>
  </div>
  <div class="sheet">${printableAreaRef.current.innerHTML}</div>
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/[^a-zA-Z0-9]+/g, '_')}_${new Date().toISOString().slice(0, 10)}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // RENDER 1: OFFICIAL DONATION RECOGNITION CERTIFICATE
  if (mode === 'donation_certificate' && asset) {
    const totalValue = asset.unitValue * asset.quantity;
    const giftValue =
      asset.acquisitionMode === 'don_mixte'
        ? asset.donorGiftValue || totalValue
        : totalValue;

    return (
      <div
        id="midf-batch-print-overlay"
        className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4"
        onClick={onClose}
      >
        <div
          id="midf-batch-print-modal-shell"
          className="relative bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[94vh] flex flex-col overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-2 flex-wrap no-print">
            <div className="flex items-center gap-2.5 text-white">
              <Award className="w-5 h-5 text-amber-400" />
              <span className="font-bold text-sm">
                Attestation de Don en Nature & Reconnaissance Pastorale
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handlePrintStandaloneHtml(`Attestation_Don_${asset.inventoryCode}`)}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Télécharger (.html)</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimer / PDF</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div
            id="midf-batch-print-root"
            className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-950"
          >
            <div
              ref={printableAreaRef}
              className="batch-a4-sheet bg-white keep-white text-slate-900 mx-auto p-8 sm:p-12 rounded-xl shadow-2xl"
              style={{
                maxWidth: '210mm',
                border: '3px double #b45309',
                backgroundColor: '#ffffff',
                color: '#0f172a',
              }}
            >
              {/* Header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottom: '2px solid #d97706',
                  paddingBottom: '16px',
                  marginBottom: '24px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div
                    style={{
                      width: '60px',
                      height: '60px',
                      borderRadius: '10px',
                      border: '1px solid #cbd5e1',
                      padding: '4px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: '#fff',
                    }}
                  >
                    {config.logoUrl ? (
                      <img
                        src={config.logoUrl}
                        alt={config.acronym}
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />
                    ) : (
                      <Cross style={{ width: '28px', height: '28px', color: '#d97706' }} />
                    )}
                  </div>
                  <div>
                    <div
                      style={{
                        fontSize: '16px',
                        fontWeight: 900,
                        color: '#92400e',
                        textTransform: 'uppercase',
                      }}
                    >
                      {config.churchName} ({config.acronym})
                    </div>
                    <div style={{ fontSize: '12px', color: '#475569' }}>
                      {config.address} · Tél : {config.phone}
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: 'right', fontSize: '11px', color: '#475569' }}>
                  <div style={{ fontWeight: 800, fontFamily: 'monospace', color: '#0f172a' }}>
                    Réf : {asset.inventoryCode}
                  </div>
                  <div>Délivré le {formatDate(new Date().toISOString().slice(0, 10))}</div>
                </div>
              </div>

              {/* Title */}
              <div style={{ textAlign: 'center', marginBottom: '26px' }}>
                <div
                  style={{
                    fontSize: '11px',
                    fontWeight: 800,
                    letterSpacing: '0.14em',
                    color: '#047857',
                    textTransform: 'uppercase',
                    marginBottom: '6px',
                  }}
                >
                  Action de Grâce & Gratitude Pastorale
                </div>
                <h1
                  style={{
                    fontFamily: 'Georgia, serif',
                    fontSize: '24px',
                    fontWeight: 900,
                    margin: 0,
                    color: '#0f172a',
                    textTransform: 'uppercase',
                  }}
                >
                  Attestation de Don en Nature
                </h1>
              </div>

              {/* Body */}
              <div style={{ fontSize: '14px', lineHeight: 1.75, color: '#1e293b', textAlign: 'justify' }}>
                <p style={{ marginBottom: '14px' }}>
                  Nous soussignés, Direction Pastorale et Trésorerie de{' '}
                  <strong>{config.churchName}</strong>, attestons avec une profonde gratitude avoir
                  reçu en date du <strong>{formatDate(asset.acquisitionDate)}</strong>, à titre de{' '}
                  <strong>
                    {asset.acquisitionMode === 'don_mixte'
                      ? 'contribution volontaire partielle'
                      : 'don volontaire gratuit et libéral'}
                  </strong>{' '}
                  de la part de :
                </p>

                <div
                  style={{
                    padding: '14px 18px',
                    borderRadius: '8px',
                    border: '1px solid #d97706',
                    backgroundColor: '#fffbeb',
                    textAlign: 'center',
                    marginBottom: '18px',
                  }}
                >
                  <div style={{ fontSize: '18px', fontWeight: 900, color: '#92400e' }}>
                    {asset.donorName || 'Fidèle Donateur'}
                  </div>
                  {asset.donorPhone && (
                    <div style={{ fontSize: '12px', color: '#475569', marginTop: '2px' }}>
                      Contact : {asset.donorPhone}
                    </div>
                  )}
                </div>

                <p style={{ marginBottom: '14px' }}>
                  Le bien matériel suivant, dûment enregistré au patrimoine inventorié de l’église
                  sous le code <strong>{asset.inventoryCode}</strong> :
                </p>

                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    marginBottom: '18px',
                    fontSize: '13px',
                  }}
                >
                  <tbody>
                    <tr>
                      <td style={{ border: '1px solid #cbd5e1', padding: '8px 12px', fontWeight: 700, backgroundColor: '#f8fafc', width: '35%' }}>
                        Désignation du Bien
                      </td>
                      <td style={{ border: '1px solid #cbd5e1', padding: '8px 12px', fontWeight: 700 }}>
                        {asset.name}
                      </td>
                    </tr>
                    <tr>
                      <td style={{ border: '1px solid #cbd5e1', padding: '8px 12px', fontWeight: 700, backgroundColor: '#f8fafc' }}>
                        Catégorie & Quantité
                      </td>
                      <td style={{ border: '1px solid #cbd5e1', padding: '8px 12px' }}>
                        {asset.category} · Quantité : {asset.quantity}
                      </td>
                    </tr>
                    <tr>
                      <td style={{ border: '1px solid #cbd5e1', padding: '8px 12px', fontWeight: 700, backgroundColor: '#f8fafc' }}>
                        Affectation / Lieu
                      </td>
                      <td style={{ border: '1px solid #cbd5e1', padding: '8px 12px' }}>
                        {asset.location} {asset.responsibleDepartment ? `(${asset.responsibleDepartment})` : ''}
                      </td>
                    </tr>
                    <tr>
                      <td style={{ border: '1px solid #cbd5e1', padding: '8px 12px', fontWeight: 700, backgroundColor: '#f8fafc' }}>
                        Valeur Estimée du Don
                      </td>
                      <td style={{ border: '1px solid #cbd5e1', padding: '8px 12px', fontWeight: 800, color: '#047857' }}>
                        {formatCurrency(giftValue, asset.currency)}
                      </td>
                    </tr>
                  </tbody>
                </table>

                <p
                  style={{
                    fontStyle: 'italic',
                    color: '#92400e',
                    textAlign: 'center',
                    marginTop: '18px',
                    marginBottom: '28px',
                    fontSize: '13px',
                  }}
                >
                  « Chacun donne comme il l’a résolu en son cœur, sans tristesse ni contrainte ;
                  car Dieu aime celui qui donne avec joie. » — 2 Corinthiens 9:7
                </p>
              </div>

              {/* Footer / Stamp / Signature */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'space-between',
                  paddingTop: '16px',
                  borderTop: '1px solid #cbd5e1',
                  fontSize: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  {qrMap[asset.id] && (
                    <img
                      src={qrMap[asset.id]}
                      alt="QR Inventaire"
                      style={{ width: '58px', height: '58px', border: '1px solid #cbd5e1', padding: '2px' }}
                    />
                  )}
                  <div style={{ fontSize: '11px', color: '#64748b' }}>
                    <div>Code Patrimoine</div>
                    <strong style={{ color: '#0f172a', fontFamily: 'monospace' }}>
                      {asset.inventoryCode}
                    </strong>
                  </div>
                </div>

                <div style={{ textAlign: 'center' }}>
                  <img
                    src={
                      config.stampUrl ||
                      SignatureService.resolveRoleStamp('pasteur', config, {
                        collaboratorName: config.leadPastor,
                      })
                    }
                    alt="Sceau Officiel Direction Pastorale"
                    style={{ width: '74px', height: '74px', objectFit: 'contain', margin: '0 auto 4px' }}
                  />
                  <div style={{ fontSize: '10px', color: '#64748b', textTransform: 'uppercase' }}>
                    Sceau Officiel de l’Église
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 700, color: '#0f172a' }}>
                    {config.signatoryTitle || 'Le Pasteur Principal'}
                  </div>
                  {(config.signatureUrl ||
                    SignatureService.resolveRoleSignature('pasteur', config, config.leadPastor)) && (
                    <img
                      src={
                        config.signatureUrl ||
                        SignatureService.resolveRoleSignature('pasteur', config, config.leadPastor)
                      }
                      alt="Signature du Pasteur"
                      style={{ maxHeight: '46px', maxWidth: '120px', objectFit: 'contain', marginLeft: 'auto', marginTop: '4px' }}
                    />
                  )}
                  <div style={{ fontWeight: 800, color: '#92400e', marginTop: '4px' }}>
                    {config.leadPastor}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // RENDER 1B: OFFICIAL DISPOSITION / LOAN RECEIVED / LEASE AGREEMENT CERTIFICATE (A4)
  if (mode === 'disposition_certificate' && asset) {
    const totalValue = asset.unitValue * asset.quantity;
    const docHeading =
      asset.acquisitionMode === 'pret_determine'
        ? 'Attestation de Prêt à Durée Déterminée'
        : asset.acquisitionMode === 'pret_indetermine'
        ? 'Attestation de Prêt à Durée Indéterminée'
        : asset.acquisitionMode === 'location'
        ? 'Fiche Contractuelle de Location / Bail'
        : asset.dispositionLabel
        ? `Attestation · ${asset.dispositionLabel}`
        : 'Attestation de Mise à Disposition de Bien';

    const actorRoleLabel =
      asset.acquisitionMode === 'location'
        ? 'Bailleur / Loueur'
        : asset.acquisitionMode === 'autre_mise_a_disposition'
        ? 'Propriétaire / Partenaire'
        : 'Prêteur / Propriétaire';

    return (
      <div
        id="midf-batch-print-overlay"
        className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4"
        onClick={onClose}
      >
        <div
          id="midf-batch-print-modal-shell"
          className="relative bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[94vh] flex flex-col overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-2 flex-wrap no-print">
            <div className="flex items-center gap-2.5 text-white">
              <FileSignature className="w-5 h-5 text-sky-400" />
              <span className="font-bold text-sm">
                {docHeading} ({asset.inventoryCode})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handlePrintStandaloneHtml(`Convention_Bien_${asset.inventoryCode}`)}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Télécharger (.html)</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimer / PDF</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div
            id="midf-batch-print-root"
            className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-950"
          >
            <div
              ref={printableAreaRef}
              className="batch-a4-sheet bg-white keep-white text-slate-900 mx-auto p-8 sm:p-12 rounded-xl shadow-2xl"
              style={{
                maxWidth: '210mm',
                border: '2.5px solid #0369a1',
                backgroundColor: '#ffffff',
                color: '#0f172a',
              }}
            >
              {/* Header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottom: '2px solid #0369a1',
                  paddingBottom: '14px',
                  marginBottom: '22px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div
                    style={{
                      width: '56px',
                      height: '56px',
                      borderRadius: '10px',
                      border: '1px solid #cbd5e1',
                      padding: '4px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: '#fff',
                    }}
                  >
                    {config.logoUrl ? (
                      <img
                        src={config.logoUrl}
                        alt={config.acronym}
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />
                    ) : (
                      <Cross style={{ width: '26px', height: '26px', color: '#0369a1' }} />
                    )}
                  </div>
                  <div>
                    <div style={{ fontSize: '15px', fontWeight: 900, color: '#0f172a', textTransform: 'uppercase' }}>
                      {config.churchName} ({config.acronym})
                    </div>
                    <div style={{ fontSize: '11.5px', color: '#475569' }}>
                      {config.address} · Tél : {config.phone}
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: 'right', fontSize: '11px', color: '#475569' }}>
                  <div style={{ fontWeight: 800, fontFamily: 'monospace', color: '#0369a1' }}>
                    Réf : {asset.inventoryCode}
                  </div>
                  {asset.invoiceOrReceiptRef && (
                    <div>Contrat : {asset.invoiceOrReceiptRef}</div>
                  )}
                  <div>Édité le {formatDate(new Date().toISOString().slice(0, 10))}</div>
                </div>
              </div>

              {/* Title */}
              <div style={{ textAlign: 'center', marginBottom: '22px' }}>
                <div
                  style={{
                    fontSize: '10.5px',
                    fontWeight: 800,
                    letterSpacing: '0.12em',
                    color: '#0369a1',
                    textTransform: 'uppercase',
                    marginBottom: '6px',
                  }}
                >
                  Gestion du Patrimoine & Engagements Matériels
                </div>
                <h1
                  style={{
                    fontFamily: 'Georgia, serif',
                    fontSize: '21px',
                    fontWeight: 900,
                    margin: 0,
                    color: '#0f172a',
                    textTransform: 'uppercase',
                  }}
                >
                  {docHeading}
                </h1>
              </div>

              <div style={{ fontSize: '13.5px', lineHeight: 1.7, color: '#1e293b' }}>
                <p style={{ marginBottom: '14px' }}>
                  La Direction Pastorale et le Service du Patrimoine de{' '}
                  <strong>{config.churchName}</strong> reconnaissent avoir pris en charge, à compter du{' '}
                  <strong>{formatDate(asset.acquisitionDate)}</strong>, le bien ci-après désigné,
                  mis à disposition par :
                </p>

                <div
                  style={{
                    padding: '12px 16px',
                    borderRadius: '8px',
                    border: '1px solid #0284c7',
                    backgroundColor: '#f0f9ff',
                    marginBottom: '16px',
                  }}
                >
                  <div style={{ fontSize: '11px', fontWeight: 800, color: '#0369a1', textTransform: 'uppercase' }}>
                    {actorRoleLabel}
                  </div>
                  <div style={{ fontSize: '16px', fontWeight: 900, color: '#0f172a', marginTop: '2px' }}>
                    {asset.ownerOrLessorName || 'Non renseigné'}
                  </div>
                  {asset.ownerOrLessorPhone && (
                    <div style={{ fontSize: '12px', color: '#475569', marginTop: '2px' }}>
                      Téléphone : {asset.ownerOrLessorPhone}
                    </div>
                  )}
                </div>

                <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '16px', fontSize: '12.5px' }}>
                  <tbody>
                    <tr>
                      <td style={{ border: '1px solid #cbd5e1', padding: '7px 11px', fontWeight: 700, backgroundColor: '#f8fafc', width: '36%' }}>
                        Désignation & Code
                      </td>
                      <td style={{ border: '1px solid #cbd5e1', padding: '7px 11px', fontWeight: 800 }}>
                        {asset.name} ({asset.inventoryCode})
                      </td>
                    </tr>
                    <tr>
                      <td style={{ border: '1px solid #cbd5e1', padding: '7px 11px', fontWeight: 700, backgroundColor: '#f8fafc' }}>
                        Catégorie · Quantité · État
                      </td>
                      <td style={{ border: '1px solid #cbd5e1', padding: '7px 11px' }}>
                        {asset.category} · Quantité : {asset.quantity} · État constaté :{' '}
                        <strong>{CONDITION_LABELS[asset.condition]}</strong>
                      </td>
                    </tr>
                    <tr>
                      <td style={{ border: '1px solid #cbd5e1', padding: '7px 11px', fontWeight: 700, backgroundColor: '#f8fafc' }}>
                        Durée / Échéance
                      </td>
                      <td style={{ border: '1px solid #cbd5e1', padding: '7px 11px', fontWeight: 700 }}>
                        {asset.acquisitionMode === 'pret_indetermine'
                          ? 'Durée indéterminée (restitution sur préavis ou demande du propriétaire)'
                          : asset.possessionEndDate
                          ? `Jusqu’au ${formatDate(asset.possessionEndDate)}`
                          : 'Terme ouvert / à convenir'}
                      </td>
                    </tr>
                    {asset.acquisitionMode === 'location' && (
                      <tr>
                        <td style={{ border: '1px solid #cbd5e1', padding: '7px 11px', fontWeight: 700, backgroundColor: '#f8fafc' }}>
                          Loyer / Redevance convenu(e)
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', padding: '7px 11px', fontWeight: 800, color: '#6d28d9' }}>
                          {asset.rentalAmount
                            ? `${formatCurrency(asset.rentalAmount, asset.currency)} ${
                                RENTAL_PERIOD_LABELS[asset.rentalPeriod || 'mois'] || ''
                              }`
                            : 'Non chiffré'}
                        </td>
                      </tr>
                    )}
                    {totalValue > 0 && (
                      <tr>
                        <td style={{ border: '1px solid #cbd5e1', padding: '7px 11px', fontWeight: 700, backgroundColor: '#f8fafc' }}>
                          Valeur estimée sous garde
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', padding: '7px 11px', fontFamily: 'monospace', fontWeight: 700 }}>
                          {formatCurrency(totalValue, asset.currency)}
                        </td>
                      </tr>
                    )}
                    <tr>
                      <td style={{ border: '1px solid #cbd5e1', padding: '7px 11px', fontWeight: 700, backgroundColor: '#f8fafc' }}>
                        Lieu d’affectation
                      </td>
                      <td style={{ border: '1px solid #cbd5e1', padding: '7px 11px' }}>
                        {asset.location}
                        {asset.responsiblePerson ? ` · Responsable : ${asset.responsiblePerson}` : ''}
                      </td>
                    </tr>
                    {asset.dispositionConditions && (
                      <tr>
                        <td style={{ border: '1px solid #cbd5e1', padding: '7px 11px', fontWeight: 700, backgroundColor: '#f8fafc' }}>
                          Conditions & Clauses
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', padding: '7px 11px' }}>
                          {asset.dispositionConditions}
                        </td>
                      </tr>
                    )}
                    <tr>
                      <td style={{ border: '1px solid #cbd5e1', padding: '7px 11px', fontWeight: 700, backgroundColor: '#f8fafc' }}>
                        Statut de détention
                      </td>
                      <td style={{ border: '1px solid #cbd5e1', padding: '7px 11px', fontWeight: 800, color: asset.isReturnedToOwner ? '#047857' : '#0369a1' }}>
                        {asset.isReturnedToOwner
                          ? `RESTITUÉ AU PROPRIÉTAIRE${
                              asset.returnedToOwnerDate ? ` le ${formatDate(asset.returnedToOwnerDate)}` : ''
                            }`
                          : 'ACTIF — SOUS LA GARDE DE L’ÉGLISE'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'space-between',
                  paddingTop: '18px',
                  borderTop: '1px solid #cbd5e1',
                  fontSize: '11.5px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {qrMap[asset.id] && (
                    <img
                      src={qrMap[asset.id]}
                      alt="QR Inventaire"
                      style={{ width: '54px', height: '54px', border: '1px solid #cbd5e1', padding: '2px' }}
                    />
                  )}
                  <div style={{ fontSize: '10px', color: '#64748b' }}>
                    <div>Code Patrimoine</div>
                    <strong style={{ color: '#0f172a', fontFamily: 'monospace' }}>
                      {asset.inventoryCode}
                    </strong>
                  </div>
                </div>

                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontWeight: 700, marginBottom: '26px' }}>Signature du {actorRoleLabel}</div>
                  <div style={{ borderTop: '1px solid #94a3b8', width: '140px', paddingTop: '3px', fontSize: '10px', color: '#475569' }}>
                    {asset.ownerOrLessorName || 'Propriétaire'}
                  </div>
                </div>

                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                    Visa Gestion des Biens
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', minHeight: '50px', marginBottom: '4px' }}>
                    <img
                      src={SignatureService.resolveRoleStamp('gestionnaire_biens', config, {
                        collaboratorName: asset.responsiblePerson,
                      })}
                      alt="Tampon Gestion des Biens"
                      style={{ height: '50px', width: 'auto', objectFit: 'contain', opacity: 0.9 }}
                    />
                    {SignatureService.resolveRoleSignature('gestionnaire_biens', config, asset.responsiblePerson) && (
                      <img
                        src={SignatureService.resolveRoleSignature('gestionnaire_biens', config, asset.responsiblePerson)}
                        alt="Signature Gestionnaire des Biens"
                        style={{ maxHeight: '40px', maxWidth: '100px', objectFit: 'contain' }}
                      />
                    )}
                  </div>
                  <div style={{ borderTop: '1px solid #94a3b8', width: '155px', paddingTop: '3px', fontSize: '10px', color: '#475569', margin: '0 auto' }}>
                    {SignatureService.resolveCollaboratorForRole('gestionnaire_biens', asset.responsiblePerson)?.name ||
                      asset.responsiblePerson ||
                      'Responsable des Biens'}
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                    Approbation Pastorale
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px', minHeight: '50px', marginBottom: '4px' }}>
                    <img
                      src={
                        config.stampUrl ||
                        SignatureService.resolveRoleStamp('pasteur', config, { collaboratorName: config.leadPastor })
                      }
                      alt="Sceau Pasteur"
                      style={{ height: '50px', width: 'auto', objectFit: 'contain', opacity: 0.85 }}
                    />
                    {SignatureService.resolveRoleSignature('pasteur', config, config.leadPastor) && (
                      <img
                        src={SignatureService.resolveRoleSignature('pasteur', config, config.leadPastor)}
                        alt="Signature Pasteur"
                        style={{ maxHeight: '40px', maxWidth: '100px', objectFit: 'contain' }}
                      />
                    )}
                  </div>
                  <div style={{ borderTop: '1px solid #94a3b8', width: '155px', paddingTop: '3px', fontSize: '10px', color: '#475569', marginLeft: 'auto' }}>
                    {config.leadPastor || 'Pasteur Principal'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // RENDER 2: PRINTABLE A4 QR INVENTORY LABELS SHEET
  if (mode === 'qr_labels') {
    return (
      <div
        id="midf-batch-print-overlay"
        className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4"
        onClick={onClose}
      >
        <div
          id="midf-batch-print-modal-shell"
          className="relative bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[94vh] flex flex-col overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-2 flex-wrap no-print">
            <div className="flex items-center gap-2.5 text-white">
              <QrCode className="w-5 h-5 text-amber-400" />
              <div>
                <span className="font-bold text-sm block">
                  Planche d’Étiquettes QR d’Inventaire ({assetsForLabels.length} bien{assetsForLabels.length > 1 ? 's' : ''})
                </span>
                <span className="text-[11px] text-slate-400">
                  À imprimer et coller sur les équipements de l’église pour un contrôle rapide
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handlePrintStandaloneHtml('Etiquettes_QR_Patrimoine')}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Télécharger (.html)</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimer Étiquettes</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div
            id="midf-batch-print-root"
            className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-950"
          >
            <div
              ref={printableAreaRef}
              className="batch-a4-sheet bg-white keep-white text-slate-900 mx-auto p-6 rounded-xl shadow-2xl"
              style={{ width: '210mm', minHeight: '297mm', backgroundColor: '#ffffff', color: '#0f172a' }}
            >
              <div
                style={{
                  borderBottom: '1px solid #cbd5e1',
                  paddingBottom: '8px',
                  marginBottom: '14px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '11px',
                  color: '#475569',
                }}
              >
                <strong style={{ color: '#0f172a', textTransform: 'uppercase' }}>
                  {config.churchName} ({config.acronym}) — Étiquettes d’Inventaire Patrimoine
                </strong>
                <span>{assetsForLabels.length} étiquette(s)</span>
              </div>

              <div
                className="labels-grid"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                  gap: '10px',
                }}
              >
                {assetsForLabels.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      border: '1.5px dashed #94a3b8',
                      borderRadius: '8px',
                      padding: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      backgroundColor: '#ffffff',
                    }}
                  >
                    {qrMap[item.id] ? (
                      <img
                        src={qrMap[item.id]}
                        alt={item.inventoryCode}
                        style={{ width: '56px', height: '56px', flexShrink: 0 }}
                      />
                    ) : (
                      <div style={{ width: '56px', height: '56px', backgroundColor: '#f1f5f9' }} />
                    )}
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: '9px', fontWeight: 800, color: '#b45309', textTransform: 'uppercase' }}>
                        {config.acronym} · PATRIMOINE
                      </div>
                      <div style={{ fontSize: '10px', fontFamily: 'monospace', fontWeight: 800, color: '#0f172a' }}>
                        {item.inventoryCode}
                      </div>
                      <div
                        style={{
                          fontSize: '9.5px',
                          fontWeight: 700,
                          color: '#1e293b',
                          lineHeight: 1.2,
                          marginTop: '2px',
                        }}
                      >
                        {item.name}
                      </div>
                      <div style={{ fontSize: '8px', color: '#475569', marginTop: '2px' }}>
                        {item.acquisitionMode === 'don_volontaire'
                          ? 'Don volontaire'
                          : item.acquisitionMode === 'don_mixte'
                          ? 'Co-financé'
                          : item.acquisitionMode === 'pret_determine'
                          ? 'Prêt (Durée dét.)'
                          : item.acquisitionMode === 'pret_indetermine'
                          ? 'Prêt (Durée indét.)'
                          : item.acquisitionMode === 'location'
                          ? 'Location / Bail'
                          : item.acquisitionMode === 'autre_mise_a_disposition'
                          ? item.dispositionLabel || 'Mise à disp.'
                          : 'Fonds Église'}{' '}
                        · {formatDate(item.acquisitionDate)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // RENDER 2B: PRINTABLE A4 EXIT & RETURN SLIP (BON DE SORTIE & DÉCHARGE DE MATÉRIEL)
  if ((mode === 'exit_slip' || slipPreviewLoan) && asset && (slipPreviewLoan || asset.activeLoan)) {
    const loanSlip = slipPreviewLoan || asset.activeLoan!;
    const condDepart = loanSlip.conditionBefore
      ? CONDITION_LABELS[loanSlip.conditionBefore]
      : CONDITION_LABELS[asset.condition];
    const condRetour = loanSlip.returnCondition
      ? CONDITION_LABELS[loanSlip.returnCondition]
      : null;

    return (
      <div
        id="midf-batch-print-overlay"
        className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4"
        onClick={onClose}
      >
        <div
          id="midf-batch-print-modal-shell"
          className="relative bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[94vh] flex flex-col overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-2 flex-wrap no-print">
            <div className="flex items-center gap-2.5 text-white">
              {mode !== 'exit_slip' && (
                <button
                  type="button"
                  onClick={() => setSlipPreviewLoan(null)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1 cursor-pointer mr-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Retour Fiche</span>
                </button>
              )}
              <FileSignature className="w-5 h-5 text-amber-400" />
              <span className="font-bold text-sm">
                Bon de Sortie & Décharge de Matériel ({loanSlip.slipNumber || asset.inventoryCode})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  handlePrintStandaloneHtml(
                    `Bon_Sortie_${loanSlip.slipNumber || asset.inventoryCode}`
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Télécharger (.html)</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimer / PDF</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div
            id="midf-batch-print-root"
            className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-950"
          >
            <div
              ref={printableAreaRef}
              className="batch-a4-sheet bg-white keep-white text-slate-900 mx-auto p-8 sm:p-10 rounded-xl shadow-2xl"
              style={{
                maxWidth: '210mm',
                border: '2px solid #0f172a',
                backgroundColor: '#ffffff',
                color: '#0f172a',
              }}
            >
              {/* Header */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderBottom: '2px solid #d97706',
                  paddingBottom: '12px',
                  marginBottom: '18px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div
                    style={{
                      width: '54px',
                      height: '54px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      padding: '4px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {config.logoUrl ? (
                      <img
                        src={config.logoUrl}
                        alt={config.acronym}
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />
                    ) : (
                      <Cross style={{ width: '26px', height: '26px', color: '#d97706' }} />
                    )}
                  </div>
                  <div>
                    <div style={{ fontSize: '15px', fontWeight: 900, color: '#0f172a', textTransform: 'uppercase' }}>
                      {config.churchName} ({config.acronym})
                    </div>
                    <div style={{ fontSize: '11px', color: '#475569' }}>
                      {config.address} · Tél : {config.phone}
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: 'right', fontSize: '11px' }}>
                  <div style={{ fontFamily: 'monospace', fontWeight: 900, fontSize: '13px', color: '#b45309' }}>
                    {loanSlip.slipNumber || `SORTIE-${asset.inventoryCode}`}
                  </div>
                  <div style={{ color: '#475569' }}>
                    Statut :{' '}
                    <strong style={{ color: loanSlip.returnedAt ? '#047857' : '#b45309' }}>
                      {loanSlip.returnedAt ? 'RETOURNÉ & CLÔTURÉ' : 'SORTIE EN COURS'}
                    </strong>
                  </div>
                </div>
              </div>

              <div style={{ textAlign: 'center', marginBottom: '18px' }}>
                <div style={{ fontSize: '10px', fontWeight: 800, letterSpacing: '0.12em', color: '#b45309', textTransform: 'uppercase' }}>
                  Gestion du Patrimoine & Logistique de l’Église
                </div>
                <h1 style={{ margin: '4px 0 0', fontSize: '20px', fontWeight: 900, textTransform: 'uppercase' }}>
                  Bon de Sortie & Suivi de Retour de Bien
                </h1>
              </div>

              {/* Section 1: Bien concerné */}
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', marginBottom: '14px' }}>
                <tbody>
                  <tr>
                    <td style={{ border: '1px solid #cbd5e1', padding: '7px 10px', backgroundColor: '#f8fafc', fontWeight: 700, width: '32%' }}>
                      Bien & Code Inventaire
                    </td>
                    <td style={{ border: '1px solid #cbd5e1', padding: '7px 10px', fontWeight: 800 }}>
                      {asset.name} <span style={{ fontFamily: 'monospace', color: '#b45309' }}>({asset.inventoryCode})</span>
                    </td>
                  </tr>
                  <tr>
                    <td style={{ border: '1px solid #cbd5e1', padding: '7px 10px', backgroundColor: '#f8fafc', fontWeight: 700 }}>
                      Catégorie · N° Série
                    </td>
                    <td style={{ border: '1px solid #cbd5e1', padding: '7px 10px' }}>
                      {asset.category} {asset.serialNumber ? `· N° Série : ${asset.serialNumber}` : ''}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ border: '1px solid #cbd5e1', padding: '7px 10px', backgroundColor: '#f8fafc', fontWeight: 700 }}>
                      Quantité Sortie · État au Départ
                    </td>
                    <td style={{ border: '1px solid #cbd5e1', padding: '7px 10px' }}>
                      <strong>{loanSlip.quantityLoaned || 1} unité(s)</strong> · État au départ : <strong>{condDepart}</strong>
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Section 2: Motif & Utilisateur */}
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', marginBottom: '16px' }}>
                <tbody>
                  <tr>
                    <td style={{ border: '1px solid #cbd5e1', padding: '7px 10px', backgroundColor: '#fffbeb', fontWeight: 700, width: '32%' }}>
                      Motif de la Sortie
                    </td>
                    <td style={{ border: '1px solid #cbd5e1', padding: '7px 10px', fontWeight: 700 }}>
                      {loanSlip.reasonCategory ? `[${loanSlip.reasonCategory}] ` : ''}
                      {loanSlip.exitReason || loanSlip.notes || 'Activité de l’église'}
                    </td>
                  </tr>
                  {loanSlip.destinationLocation && (
                    <tr>
                      <td style={{ border: '1px solid #cbd5e1', padding: '7px 10px', backgroundColor: '#f8fafc', fontWeight: 700 }}>
                        Destination / Lieu d’utilisation
                      </td>
                      <td style={{ border: '1px solid #cbd5e1', padding: '7px 10px' }}>
                        {loanSlip.destinationLocation}
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td style={{ border: '1px solid #cbd5e1', padding: '7px 10px', backgroundColor: '#f8fafc', fontWeight: 700 }}>
                      Nom de l’Utilisateur / Responsable
                    </td>
                    <td style={{ border: '1px solid #cbd5e1', padding: '7px 10px', fontWeight: 800 }}>
                      {loanSlip.borrowerName}
                      {loanSlip.departmentOrCell ? ` · ${loanSlip.departmentOrCell}` : ''}
                      {loanSlip.borrowerPhone ? ` · Tél : ${loanSlip.borrowerPhone}` : ''}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ border: '1px solid #cbd5e1', padding: '7px 10px', backgroundColor: '#f8fafc', fontWeight: 700 }}>
                      Date de Sortie & Retour Prévu
                    </td>
                    <td style={{ border: '1px solid #cbd5e1', padding: '7px 10px' }}>
                      Sorti le <strong>{formatDate(loanSlip.borrowedAt)}</strong>
                      {loanSlip.expectedReturnDate
                        ? ` · Retour prévu le ${formatDate(loanSlip.expectedReturnDate)}`
                        : ''}
                    </td>
                  </tr>
                  {loanSlip.authorizedBy && (
                    <tr>
                      <td style={{ border: '1px solid #cbd5e1', padding: '7px 10px', backgroundColor: '#f8fafc', fontWeight: 700 }}>
                        Sortie Autorisée par
                      </td>
                      <td style={{ border: '1px solid #cbd5e1', padding: '7px 10px' }}>
                        {loanSlip.authorizedBy}
                      </td>
                    </tr>
                  )}
                  {loanSlip.notes && (
                    <tr>
                      <td style={{ border: '1px solid #cbd5e1', padding: '7px 10px', backgroundColor: '#f8fafc', fontWeight: 700 }}>
                        Accessoires / Remarques Départ
                      </td>
                      <td style={{ border: '1px solid #cbd5e1', padding: '7px 10px' }}>
                        {loanSlip.notes}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              {/* Section 3: Constat de Retour après Utilisation */}
              <div
                style={{
                  border: '1.5px solid #0f172a',
                  borderRadius: '8px',
                  padding: '12px 14px',
                  backgroundColor: loanSlip.returnedAt ? '#ecfdf5' : '#f8fafc',
                  marginBottom: '18px',
                }}
              >
                <div style={{ fontSize: '12px', fontWeight: 900, textTransform: 'uppercase', marginBottom: '8px', color: '#0f172a' }}>
                  Constat de Retour & État Après Utilisation
                </div>
                {loanSlip.returnedAt ? (
                  <div style={{ fontSize: '12px', lineHeight: 1.6 }}>
                    <div>
                      <strong>Date de retour effective :</strong> {formatDate(loanSlip.returnedAt)} ·{' '}
                      <strong>État après utilisation :</strong>{' '}
                      <span style={{ fontWeight: 800, color: '#047857' }}>
                        {condRetour || 'Non précisé'}
                      </span>
                    </div>
                    {loanSlip.receivedBy && (
                      <div>
                        <strong>Réceptionné par :</strong> {loanSlip.receivedBy}
                      </div>
                    )}
                    {loanSlip.returnNotes && (
                      <div>
                        <strong>Observations au retour :</strong> {loanSlip.returnNotes}
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{ fontSize: '11.5px', color: '#475569', lineHeight: 1.9 }}>
                    <div>Date de retour effective : ____ / ____ / ________ &nbsp;&nbsp;|&nbsp;&nbsp; État au retour : [ ] Neuf &nbsp;[ ] Bon &nbsp;[ ] À réviser &nbsp;[ ] En panne</div>
                    <div>Réceptionné par : ____________________________ &nbsp;&nbsp;|&nbsp;&nbsp; Observations : ______________________________________</div>
                  </div>
                )}
              </div>

              {/* Signatures & QR */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: '11.5px', paddingTop: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {qrMap[asset.id] && (
                    <img
                      src={qrMap[asset.id]}
                      alt="QR"
                      style={{ width: '54px', height: '54px', border: '1px solid #cbd5e1', padding: '2px' }}
                    />
                  )}
                  <div style={{ fontSize: '10px', color: '#64748b' }}>
                    <div>Code Patrimoine</div>
                    <strong style={{ color: '#0f172a', fontFamily: 'monospace' }}>{asset.inventoryCode}</strong>
                  </div>
                </div>

                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontWeight: 700, marginBottom: '26px' }}>Signature de l’Utilisateur</div>
                  <div style={{ borderTop: '1px solid #94a3b8', width: '150px', paddingTop: '3px', fontSize: '10px', color: '#475569' }}>
                    {loanSlip.borrowerName}
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 700, marginBottom: '4px' }}>Visa Patrimoine / Gestion des Biens</div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px', minHeight: '52px', marginBottom: '4px' }}>
                    <img
                      src={SignatureService.resolveRoleStamp('gestionnaire_biens', config, {
                        collaboratorName: loanSlip.authorizedBy,
                      })}
                      alt="Tampon Gestion des Biens"
                      style={{ height: '54px', width: 'auto', objectFit: 'contain', opacity: 0.9 }}
                    />
                    {SignatureService.resolveRoleSignature('gestionnaire_biens', config, loanSlip.authorizedBy) && (
                      <img
                        src={SignatureService.resolveRoleSignature('gestionnaire_biens', config, loanSlip.authorizedBy)}
                        alt="Signature Responsable Biens"
                        style={{ maxHeight: '44px', maxWidth: '120px', objectFit: 'contain' }}
                      />
                    )}
                  </div>
                  <div style={{ borderTop: '1px solid #94a3b8', width: '190px', paddingTop: '3px', fontSize: '10px', color: '#475569', marginLeft: 'auto' }}>
                    {loanSlip.authorizedBy ||
                      SignatureService.resolveCollaboratorForRole('gestionnaire_biens')?.name ||
                      'Responsable Gestion des Biens'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // RENDER 3: DETAIL, MAINTENANCE & LOAN TRACKING MODAL
  if (!asset) return null;
  const totalValue = asset.unitValue * asset.quantity;
  const maintenanceLogs = asset.maintenanceLogs || [];
  const loanHistory = asset.loanHistory || [];
  const totalMaintenanceCost = maintenanceLogs.reduce((s, m) => s + (m.cost || 0), 0);

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-3xl max-h-[92vh] overflow-hidden flex flex-col my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center shrink-0">
              <Package className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-mono text-amber-300 font-bold">
                {asset.inventoryCode} · {asset.category}
              </div>
              <h2 className="text-sm sm:text-base font-bold text-white truncate">{asset.name}</h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {canManageAssets && onEditAsset && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditAsset(asset);
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold cursor-pointer"
              >
                Modifier
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="px-6 pt-3 pb-0 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setDetailTab('overview')}
            className={`px-3 py-2 text-xs font-bold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              detailTab === 'overview'
                ? 'border-amber-500 text-amber-700 dark:text-amber-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Fiche & Origine
          </button>
          <button
            type="button"
            onClick={() => setDetailTab('maintenance')}
            className={`px-3 py-2 text-xs font-bold border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              detailTab === 'maintenance'
                ? 'border-amber-500 text-amber-700 dark:text-amber-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Entretien & Réparations ({maintenanceLogs.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setDetailTab('loan')}
            className={`px-3 py-2 text-xs font-bold border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              detailTab === 'loan'
                ? 'border-amber-500 text-amber-700 dark:text-amber-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>
              Sortie, Prêt & Retour {asset.activeLoan ? '(En sortie)' : `(${loanHistory.length})`}
            </span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {detailTab === 'overview' && (
            <>
              <div className="flex flex-col sm:flex-row gap-5 items-start">
                <div className="w-full sm:w-44 h-36 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 overflow-hidden flex items-center justify-center shrink-0">
                  {asset.photoUrl ? (
                    <img
                      src={asset.photoUrl}
                      alt={asset.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Package className="w-10 h-10 text-slate-400" />
                  )}
                </div>

                <div className="flex-1 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2 text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                      {asset.inventoryCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {asset.acquisitionMode === 'location'
                        ? 'Loué depuis le'
                        : asset.acquisitionMode === 'pret_determine' ||
                          asset.acquisitionMode === 'pret_indetermine'
                        ? 'Prêté depuis le'
                        : asset.acquisitionMode === 'autre_mise_a_disposition'
                        ? 'Mis à disposition le'
                        : 'Acquis le'}{' '}
                      {formatDate(asset.acquisitionDate)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Qté : {asset.quantity}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      État : {CONDITION_LABELS[asset.condition]}
                    </span>
                  </div>

                  {asset.acquisitionMode === 'location' && asset.rentalAmount ? (
                    <div className="space-y-0.5">
                      <div className="text-lg font-extrabold font-mono tabular-nums text-violet-700 dark:text-violet-400">
                        {formatCurrency(asset.rentalAmount, asset.currency)}{' '}
                        <span className="text-xs font-semibold">
                          {RENTAL_PERIOD_LABELS[asset.rentalPeriod || 'mois'] || ''}
                        </span>
                      </div>
                      {totalValue > 0 && (
                        <div className="text-[11px] text-slate-500 font-mono">
                          Valeur estimée sous garde : {formatCurrency(totalValue, asset.currency)}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-lg font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(totalValue, asset.currency)}
                      {isExternalDisposition(asset.acquisitionMode) && (
                        <span className="text-xs font-semibold text-sky-600 dark:text-sky-400 ml-2">
                          (Valeur sous garde — n’appartient pas en propre à l’église)
                        </span>
                      )}
                      {asset.quantity > 1 && !isExternalDisposition(asset.acquisitionMode) && (
                        <span className="text-xs font-normal text-slate-500 ml-2">
                          ({formatCurrency(asset.unitValue, asset.currency)} / unité)
                        </span>
                      )}
                    </div>
                  )}

                  <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-bold flex items-center gap-1.5 text-slate-800 dark:text-slate-100">
                        {asset.acquisitionMode === 'don_volontaire' ? (
                          <>
                            <HeartHandshake className="w-4 h-4 text-emerald-600" />
                            <span>Acquisition par Don Volontaire</span>
                          </>
                        ) : asset.acquisitionMode === 'don_mixte' ? (
                          <>
                            <Building2 className="w-4 h-4 text-indigo-600" />
                            <span>Co-financé (Don volontaire + Fonds de l’église)</span>
                          </>
                        ) : asset.acquisitionMode === 'pret_determine' ? (
                          <>
                            <Clock className="w-4 h-4 text-sky-600" />
                            <span>Bien prêté à l’église · Durée déterminée</span>
                          </>
                        ) : asset.acquisitionMode === 'pret_indetermine' ? (
                          <>
                            <InfinityIcon className="w-4 h-4 text-teal-600" />
                            <span>Bien prêté à l’église · Durée indéterminée</span>
                          </>
                        ) : asset.acquisitionMode === 'location' ? (
                          <>
                            <KeyRound className="w-4 h-4 text-violet-600" />
                            <span>Bien loué / en bail par l’église</span>
                          </>
                        ) : asset.acquisitionMode === 'autre_mise_a_disposition' ? (
                          <>
                            <FileText className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                            <span>{asset.dispositionLabel || 'Autre mise à disposition'}</span>
                          </>
                        ) : (
                          <>
                            <Building2 className="w-4 h-4 text-amber-600" />
                            <span>Acheté avec les Fonds de l’Église</span>
                          </>
                        )}
                      </div>

                      {isExternalDisposition(asset.acquisitionMode) && canManageAssets && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextReturned = !asset.isReturnedToOwner;
                            onUpdateAsset({
                              ...asset,
                              isReturnedToOwner: nextReturned,
                              returnedToOwnerDate: nextReturned
                                ? new Date().toISOString().slice(0, 10)
                                : undefined,
                            });
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                            asset.isReturnedToOwner
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 hover:bg-emerald-200'
                              : 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 hover:bg-sky-200'
                          }`}
                        >
                          {asset.isReturnedToOwner
                            ? 'Restitué · Réactiver en garde'
                            : 'Marquer restitué au propriétaire'}
                        </button>
                      )}
                    </div>

                    {asset.donorName && !isExternalDisposition(asset.acquisitionMode) && (
                      <div className="text-slate-600 dark:text-slate-300">
                        Donateur : <strong>{asset.donorName}</strong>
                        {asset.donorPhone ? ` (${asset.donorPhone})` : ''}
                      </div>
                    )}

                    {isExternalDisposition(asset.acquisitionMode) && (
                      <>
                        {asset.ownerOrLessorName && (
                          <div className="text-slate-600 dark:text-slate-300">
                            {asset.acquisitionMode === 'location'
                              ? 'Bailleur / Loueur'
                              : asset.acquisitionMode === 'autre_mise_a_disposition'
                              ? 'Propriétaire / Partenaire'
                              : 'Prêteur / Propriétaire'}{' '}
                            : <strong>{asset.ownerOrLessorName}</strong>
                            {asset.ownerOrLessorPhone ? ` (${asset.ownerOrLessorPhone})` : ''}
                          </div>
                        )}
                        <div className="text-slate-600 dark:text-slate-300">
                          Échéance / Fin :{' '}
                          <strong>
                            {asset.acquisitionMode === 'pret_indetermine'
                              ? 'Durée indéterminée (sans date de fin imposée)'
                              : asset.possessionEndDate
                              ? formatDate(asset.possessionEndDate)
                              : 'Non précisée'}
                          </strong>
                          {asset.possessionEndDate &&
                            !asset.isReturnedToOwner &&
                            asset.possessionEndDate < new Date().toISOString().slice(0, 10) && (
                              <span className="text-rose-600 dark:text-rose-400 font-bold ml-1.5">
                                (Échéance dépassée — renouveler ou restituer)
                              </span>
                            )}
                        </div>
                        {asset.isReturnedToOwner && (
                          <div className="text-emerald-700 dark:text-emerald-400 font-semibold">
                            Bien restitué au propriétaire
                            {asset.returnedToOwnerDate
                              ? ` le ${formatDate(asset.returnedToOwnerDate)}`
                              : ''}
                          </div>
                        )}
                        {asset.invoiceOrReceiptRef && (
                          <div className="text-slate-600 dark:text-slate-300">
                            Réf. contrat / décharge : <strong>{asset.invoiceOrReceiptRef}</strong>
                          </div>
                        )}
                        {asset.dispositionConditions && (
                          <div className="text-slate-600 dark:text-slate-300 italic">
                            Conditions : {asset.dispositionConditions}
                          </div>
                        )}
                      </>
                    )}

                    {asset.supplierOrOrigin && !isExternalDisposition(asset.acquisitionMode) && (
                      <div className="text-slate-600 dark:text-slate-300">
                        Fournisseur : <strong>{asset.supplierOrOrigin}</strong>
                        {asset.invoiceOrReceiptRef ? ` · Réf : ${asset.invoiceOrReceiptRef}` : ''}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>
                    Localisation : <strong className="text-slate-900 dark:text-white">{asset.location}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <UserCheck className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>
                    Responsable :{' '}
                    <strong className="text-slate-900 dark:text-white">
                      {asset.responsiblePerson || 'Non assigné'}
                    </strong>
                    {asset.responsibleDepartment ? ` (${asset.responsibleDepartment})` : ''}
                  </span>
                </div>
                {asset.brandModel && (
                  <div className="text-slate-600 dark:text-slate-300">
                    Marque / Modèle : <strong>{asset.brandModel}</strong>
                  </div>
                )}
                {asset.serialNumber && (
                  <div className="text-slate-600 dark:text-slate-300 font-mono">
                    N° Série / Réf : <strong>{asset.serialNumber}</strong>
                  </div>
                )}
                {asset.warrantyExpiryDate && (
                  <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                    <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>Garantie jusqu’au {formatDate(asset.warrantyExpiryDate)}</span>
                  </div>
                )}
                {asset.isInsured && (
                  <div className="flex items-center gap-1.5 text-sky-700 dark:text-sky-400 font-semibold">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Bien assuré / Titre sécurisé</span>
                  </div>
                )}
              </div>

              {asset.notes && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
                  <div className="font-bold text-slate-900 dark:text-white mb-1">Notes :</div>
                  {asset.notes}
                </div>
              )}
            </>
          )}

          {detailTab === 'maintenance' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400">
                  Coût cumulé des entretiens & réparations :{' '}
                  <strong className="text-slate-900 dark:text-white font-mono tabular-nums">
                    {formatCurrency(totalMaintenanceCost, asset.currency)}
                  </strong>
                </span>
              </div>

              {canManageAssets && (
                <form
                  onSubmit={handleAddMaintenance}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-3"
                >
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Ajouter une intervention d’entretien ou réparation
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                    <input
                      type="date"
                      value={maintDate}
                      onChange={(e) => setMaintDate(e.target.value)}
                      className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                    <select
                      value={maintType}
                      onChange={(e) => setMaintType(e.target.value as any)}
                      className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="entretien">Entretien régulier</option>
                      <option value="reparation">Réparation</option>
                      <option value="controle">Contrôle / Audit</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      value={maintCost}
                      onChange={(e) => setMaintCost(e.target.value)}
                      placeholder={`Coût (${asset.currency})`}
                      className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono tabular-nums"
                    />
                    <input
                      type="text"
                      value={maintTech}
                      onChange={(e) => setMaintTech(e.target.value)}
                      placeholder="Technicien / Prestataire"
                      className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={maintDesc}
                      onChange={(e) => setMaintDesc(e.target.value)}
                      placeholder="Description des travaux effectués..."
                      className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Ajouter</span>
                    </button>
                  </div>
                </form>
              )}

              {maintenanceLogs.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  Aucune intervention enregistrée pour ce bien.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {maintenanceLogs.map((log) => (
                    <div key={log.id} className="p-3 bg-white dark:bg-slate-900 flex items-start justify-between gap-3 text-xs">
                      <div className="space-y-0.5">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {log.description}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {formatDate(log.date)} · {log.type.toUpperCase()}
                          {log.performedBy ? ` · Par ${log.performedBy}` : ''}
                        </div>
                      </div>
                      <span className="font-mono tabular-nums font-bold text-slate-800 dark:text-amber-300 shrink-0">
                        {formatCurrency(log.cost, asset.currency)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {detailTab === 'loan' && (
            <div className="space-y-4">
              {asset.activeLoan ? (
                <div className="p-4 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/30 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-amber-800 dark:text-amber-300">
                          {asset.activeLoan.slipNumber || 'SORTIE EN COURS'}
                        </span>
                        {asset.activeLoan.reasonCategory && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-bold text-slate-900 dark:text-white">
                              {asset.activeLoan.reasonCategory}
                            </span>
                          </>
                        )}
                        {asset.activeLoan.expectedReturnDate &&
                          asset.activeLoan.expectedReturnDate < new Date().toISOString().slice(0, 10) && (
                            <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-bold">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              Retour en retard
                            </span>
                          )}
                      </div>

                      <div className="font-bold text-sm text-slate-900 dark:text-white">
                        Utilisateur : {asset.activeLoan.borrowerName}
                        {asset.activeLoan.departmentOrCell
                          ? ` (${asset.activeLoan.departmentOrCell})`
                          : ''}
                      </div>

                      {asset.activeLoan.exitReason && (
                        <div className="text-slate-700 dark:text-slate-200">
                          <strong>Motif :</strong> {asset.activeLoan.exitReason}
                        </div>
                      )}

                      <div className="text-slate-600 dark:text-slate-300 flex flex-wrap gap-x-3 gap-y-1">
                        <span>
                          Sorti le <strong>{formatDate(asset.activeLoan.borrowedAt)}</strong>
                        </span>
                        {asset.activeLoan.expectedReturnDate && (
                          <span>
                            · Retour prévu :{' '}
                            <strong>{formatDate(asset.activeLoan.expectedReturnDate)}</strong>
                          </span>
                        )}
                        <span>
                          · Qté : <strong>{asset.activeLoan.quantityLoaned || 1}</strong>
                        </span>
                        {asset.activeLoan.conditionBefore && (
                          <span>
                            · État départ :{' '}
                            <strong>{CONDITION_LABELS[asset.activeLoan.conditionBefore]}</strong>
                          </span>
                        )}
                      </div>

                      {(asset.activeLoan.destinationLocation ||
                        asset.activeLoan.borrowerPhone ||
                        asset.activeLoan.authorizedBy) && (
                        <div className="text-[11px] text-slate-600 dark:text-slate-400">
                          {asset.activeLoan.destinationLocation &&
                            `Lieu : ${asset.activeLoan.destinationLocation}`}
                          {asset.activeLoan.borrowerPhone &&
                            ` · Tél : ${asset.activeLoan.borrowerPhone}`}
                          {asset.activeLoan.authorizedBy &&
                            ` · Autorisé par : ${asset.activeLoan.authorizedBy}`}
                        </div>
                      )}

                      {asset.activeLoan.notes && (
                        <div className="text-slate-600 dark:text-slate-400 italic">
                          Note départ : {asset.activeLoan.notes}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSlipPreviewLoan(asset.activeLoan!)}
                        className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5 text-amber-600" />
                        <span>Bon de Sortie A4</span>
                      </button>
                      {canManageAssets && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsReturnFormOpen((v) => !v);
                            setReturnCondition(
                              asset.activeLoan?.conditionBefore || asset.condition
                            );
                          }}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Enregistrer le Retour & État</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Inline Return Inspection Form */}
                  {isReturnFormOpen && canManageAssets && (
                    <form
                      onSubmit={handleConfirmReturnLoan}
                      className="mt-3 p-4 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 space-y-3"
                    >
                      <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                        Constat de Retour & État Après Utilisation
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                            Date de retour effective *
                          </label>
                          <input
                            type="date"
                            required
                            value={returnedAt}
                            onChange={(e) => setReturnedAt(e.target.value)}
                            className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                            État après utilisation *
                          </label>
                          <select
                            value={returnCondition}
                            onChange={(e) =>
                              setReturnCondition(e.target.value as AssetCondition)
                            }
                            className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-semibold"
                          >
                            <option value="neuf">Neuf / Impeccable</option>
                            <option value="bon">Bon état</option>
                            <option value="a_reviser">À réviser / Nettoyage requis</option>
                            <option value="en_panne">En panne / Endommagé</option>
                            <option value="reforme">Hors service / Réformé</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                            Réceptionné par
                          </label>
                          <input
                            type="text"
                            value={receivedBy}
                            onChange={(e) => setReceivedBy(e.target.value)}
                            placeholder="Nom du réceptionnaire"
                            className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          Observations après utilisation (accessoires, usure, incident...)
                        </label>
                        <input
                          type="text"
                          value={returnNotes}
                          onChange={(e) => setReturnNotes(e.target.value)}
                          placeholder="Ex: Matériel complet et nettoyé, ou 1 câble XLR manquant..."
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                        />
                      </div>

                      <div className="space-y-1.5 text-xs">
                        <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                          <input
                            type="checkbox"
                            checked={syncAssetCondition}
                            onChange={(e) => setSyncAssetCondition(e.target.checked)}
                            className="w-4 h-4 accent-emerald-600"
                          />
                          <span>
                            Mettre à jour l’état général de ce bien dans l’inventaire ({CONDITION_LABELS[returnCondition]})
                          </span>
                        </label>

                        {(returnCondition === 'a_reviser' ||
                          returnCondition === 'en_panne') && (
                          <label className="flex items-center gap-2 cursor-pointer text-amber-800 dark:text-amber-300 font-semibold">
                            <input
                              type="checkbox"
                              checked={createMaintenanceOnReturn}
                              onChange={(e) =>
                                setCreateMaintenanceOnReturn(e.target.checked)
                              }
                              className="w-4 h-4 accent-amber-600"
                            />
                            <span>
                              Créer automatiquement une fiche de contrôle / réparation dans l’onglet Entretien
                            </span>
                          </label>
                        )}
                      </div>

                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setIsReturnFormOpen(false)}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                        >
                          Annuler
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                        >
                          Valider le Retour
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ) : (
                canManageAssets && (
                  <form
                    onSubmit={handleLendAsset}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-3"
                  >
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Enregistrer une Sortie de Bien (Croisade d’évangélisation, Cellule, Mission...)
                    </div>

                    {members.length > 0 && (
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          Sélectionner rapidement un membre responsable (optionnel)
                        </label>
                        <select
                          value={selectedBorrowerMemberId}
                          onChange={(e) => handleSelectBorrowerMember(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <option value="">-- Choisir un membre ou saisir manuellement ci-dessous --</option>
                          {members.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.firstName} {m.lastName} ({m.department || m.cellGroup})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          Type / Catégorie de motif *
                        </label>
                        <select
                          value={reasonCategory}
                          onChange={(e) =>
                            setReasonCategory(e.target.value as AssetExitReasonCategory)
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          {EXIT_REASON_CATEGORIES.map((rc) => (
                            <option key={rc} value={rc}>
                              {rc}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          Précision du motif de sortie *
                        </label>
                        <input
                          type="text"
                          required
                          value={exitReason}
                          onChange={(e) => setExitReason(e.target.value)}
                          placeholder="Ex: Croisade d’évangélisation Place Ficgayo"
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          Nom de l’utilisateur / Emprunteur *
                        </label>
                        <input
                          type="text"
                          required
                          value={borrowerName}
                          onChange={(e) => setBorrowerName(e.target.value)}
                          placeholder="Nom complet du responsable"
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          Téléphone de l’utilisateur
                        </label>
                        <input
                          type="text"
                          value={borrowerPhone}
                          onChange={(e) => setBorrowerPhone(e.target.value)}
                          placeholder="+225 07..."
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          Département / Cellule / Équipe
                        </label>
                        <input
                          type="text"
                          value={borrowerDept}
                          onChange={(e) => setBorrowerDept(e.target.value)}
                          placeholder="Ex: Évangélisation & Missions"
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          Lieu / Destination de la sortie
                        </label>
                        <input
                          type="text"
                          value={destinationLocation}
                          onChange={(e) => setDestinationLocation(e.target.value)}
                          placeholder="Ex: Esplanade Abobo / Salle annexe"
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          Date de sortie *
                        </label>
                        <input
                          type="date"
                          required
                          value={borrowedAt}
                          onChange={(e) => setBorrowedAt(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          Date de retour prévue *
                        </label>
                        <input
                          type="date"
                          required
                          value={expectedReturnDate}
                          onChange={(e) => setExpectedReturnDate(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          Quantité sortie (max {asset.quantity})
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={Math.max(1, asset.quantity || 1)}
                          value={quantityLoaned}
                          onChange={(e) => setQuantityLoaned(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          État du bien au départ
                        </label>
                        <select
                          value={conditionBefore}
                          onChange={(e) =>
                            setConditionBefore(e.target.value as AssetCondition)
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <option value="neuf">Neuf</option>
                          <option value="bon">Bon état</option>
                          <option value="a_reviser">À réviser</option>
                          <option value="en_panne">En panne</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          Autorisé par
                        </label>
                        <input
                          type="text"
                          value={authorizedBy}
                          onChange={(e) => setAuthorizedBy(e.target.value)}
                          placeholder="Pasteur / Responsable Patrimoine"
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          Accessoires / Remarques au départ
                        </label>
                        <input
                          type="text"
                          value={loanNotes}
                          onChange={(e) => setLoanNotes(e.target.value)}
                          placeholder="Ex: Avec housse, câbles et rallonges..."
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={openSlipAfterSave}
                          onChange={(e) => setOpenSlipAfterSave(e.target.checked)}
                          className="w-4 h-4 accent-amber-500"
                        />
                        <span>Générer le Bon de Sortie imprimable juste après</span>
                      </label>

                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer shrink-0"
                      >
                        Valider la Sortie du Bien
                      </button>
                    </div>
                  </form>
                )
              )}

              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Historique complet des sorties & retours ({loanHistory.length})
                </div>
                {loanHistory.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    Aucune sortie enregistrée pour ce bien.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    {loanHistory.map((h) => (
                      <div
                        key={h.id}
                        className="p-3.5 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {h.slipNumber && (
                              <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
                                {h.slipNumber}
                              </span>
                            )}
                            <span className="font-bold text-slate-900 dark:text-white">
                              {h.borrowerName}
                            </span>
                            {h.departmentOrCell && (
                              <span className="text-slate-500">· {h.departmentOrCell}</span>
                            )}
                            {h.quantityLoaned && (
                              <span className="text-slate-500 font-mono">
                                · Qté : {h.quantityLoaned}
                              </span>
                            )}
                          </div>

                          <div className="text-slate-700 dark:text-slate-300">
                            {h.reasonCategory ? <strong>{h.reasonCategory} : </strong> : null}
                            {h.exitReason || h.notes || 'Sortie enregistrée'}
                            {h.destinationLocation ? ` (${h.destinationLocation})` : ''}
                          </div>

                          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap gap-x-2">
                            <span>Sorti le {formatDate(h.borrowedAt)}</span>
                            {h.expectedReturnDate && (
                              <span>· Prévu le {formatDate(h.expectedReturnDate)}</span>
                            )}
                            {h.conditionBefore && (
                              <span>
                                · Départ : <strong>{CONDITION_LABELS[h.conditionBefore]}</strong>
                              </span>
                            )}
                            {h.returnCondition && (
                              <span>
                                → Après utilisation :{' '}
                                <strong
                                  className={
                                    h.returnCondition === 'en_panne'
                                      ? 'text-rose-600'
                                      : h.returnCondition === 'a_reviser'
                                      ? 'text-amber-600'
                                      : 'text-emerald-600'
                                  }
                                >
                                  {CONDITION_LABELS[h.returnCondition]}
                                </strong>
                              </span>
                            )}
                          </div>

                          {h.returnNotes && (
                            <div className="text-[11px] text-slate-600 dark:text-slate-400 italic">
                              Constat retour : {h.returnNotes}
                              {h.receivedBy ? ` (Reçu par ${h.receivedBy})` : ''}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`text-[11px] font-bold ${
                              h.returnedAt ? 'text-emerald-600' : 'text-amber-600'
                            }`}
                          >
                            {h.returnedAt
                              ? `Retourné le ${formatDate(h.returnedAt)}`
                              : 'Sortie en cours'}
                          </span>
                          <button
                            type="button"
                            onClick={() => setSlipPreviewLoan(h)}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                            title="Imprimer le Bon de Sortie & Constat de Retour"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
