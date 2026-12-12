import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Package,
  Calendar,
  Building2,
  HeartHandshake,
  Split,
  Upload,
  Trash2,
  CheckCircle2,
  MapPin,
  UserCheck,
  ShieldCheck,
  Receipt,
  Coins,
  Clock,
  Infinity as InfinityIcon,
  KeyRound,
  FileText,
} from 'lucide-react';
import {
  ChurchAsset,
  AssetCategory,
  AssetAcquisitionMode,
  AssetCondition,
  ChurchConfig,
  Member,
  Department,
} from '../types';
import { StorageService } from '../services/storage';
import { formatCurrency } from '../lib/formatters';

interface AssetFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ChurchConfig;
  members: Member[];
  assetToEdit?: ChurchAsset | null;
  canRecordTreasuryExpense?: boolean;
  onSave: (
    data: Omit<ChurchAsset, 'id' | 'inventoryCode' | 'createdAt' | 'updatedAt'> & {
      inventoryCode?: string;
    },
    options?: {
      recordAsTreasuryExpense?: boolean;
      expensePaymentMethod?: string;
    }
  ) => void;
}

const ASSET_CATEGORIES: AssetCategory[] = [
  'Sonorisation & Audio',
  'Instruments de Musique',
  'Médias, Vidéo & Informatique',
  'Mobilier & Culte',
  'Immobilier & Terrains',
  'Véhicules & Logistique',
  'Énergie & Sécurité',
  'Livres, Bibles & Sacrements',
  'Autre Bien',
];

const ASSET_CONDITIONS: { value: AssetCondition; label: string }[] = [
  { value: 'neuf', label: 'Neuf' },
  { value: 'bon', label: 'Bon état' },
  { value: 'a_reviser', label: 'À réviser / Entretien' },
  { value: 'en_panne', label: 'En panne / Hors service' },
  { value: 'reforme', label: 'Réformé / Cédé' },
];

const DEPARTMENTS: Department[] = [
  'Pastorale',
  'Médias & Communication',
  'Louange & Adoration',
  'Protocole & Accueil',
  'Action Sociale & Diaconat',
  'Intercession & Délivrance',
  'École du Dimanche (Enfants)',
  'Jeunesse (Impact)',
  'Département des Femmes',
  'Département des Hommes',
];

async function compressImageToDataUrl(file: File, maxDim = 640): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossible de lire le fichier'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Image invalide'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export const AssetFormModal: React.FC<AssetFormModalProps> = ({
  isOpen,
  onClose,
  config,
  members,
  assetToEdit,
  canRecordTreasuryExpense = true,
  onSave,
}) => {
  const branches = useMemo(() => StorageService.getBranches(), [isOpen]);
  const todayStr = new Date().toISOString().slice(0, 10);

  const [inventoryCode, setInventoryCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<AssetCategory>('Sonorisation & Audio');
  const [quantity, setQuantity] = useState<number>(1);
  const [acquisitionDate, setAcquisitionDate] = useState<string>(todayStr);
  const [acquisitionMode, setAcquisitionMode] = useState<AssetAcquisitionMode>('achat_fonds');
  const [unitValue, setUnitValue] = useState<string>('');
  const [churchFundsShare, setChurchFundsShare] = useState<string>('');
  const [donorGiftValue, setDonorGiftValue] = useState<string>('');

  const [donorMemberId, setDonorMemberId] = useState<string>('');
  const [donorName, setDonorName] = useState<string>('');
  const [donorPhone, setDonorPhone] = useState<string>('');
  const [isAnonymousDonor, setIsAnonymousDonor] = useState<boolean>(false);

  const [supplierOrOrigin, setSupplierOrOrigin] = useState<string>('');
  const [invoiceOrReceiptRef, setInvoiceOrReceiptRef] = useState<string>('');

  // Fields for pret_determine, pret_indetermine, location, autre_mise_a_disposition
  const [ownerOrLessorMemberId, setOwnerOrLessorMemberId] = useState<string>('');
  const [ownerOrLessorName, setOwnerOrLessorName] = useState<string>('');
  const [ownerOrLessorPhone, setOwnerOrLessorPhone] = useState<string>('');
  const [possessionEndDate, setPossessionEndDate] = useState<string>('');
  const [rentalAmount, setRentalAmount] = useState<string>('');
  const [rentalPeriod, setRentalPeriod] = useState<string>('mois');
  const [dispositionLabel, setDispositionLabel] = useState<string>('');
  const [dispositionConditions, setDispositionConditions] = useState<string>('');
  const [isReturnedToOwner, setIsReturnedToOwner] = useState<boolean>(false);
  const [returnedToOwnerDate, setReturnedToOwnerDate] = useState<string>('');

  const [condition, setCondition] = useState<AssetCondition>('neuf');
  const [location, setLocation] = useState<string>('Temple Principal');
  const [branchId, setBranchId] = useState<string>('branch-central');
  const [responsiblePerson, setResponsiblePerson] = useState<string>('');
  const [responsibleDepartment, setResponsibleDepartment] = useState<string>('Médias & Communication');
  const [brandModel, setBrandModel] = useState<string>('');
  const [serialNumber, setSerialNumber] = useState<string>('');
  const [warrantyExpiryDate, setWarrantyExpiryDate] = useState<string>('');
  const [isInsured, setIsInsured] = useState<boolean>(false);
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  // Optional treasury bridge when creating a purchased or rented asset
  const [recordAsTreasuryExpense, setRecordAsTreasuryExpense] = useState<boolean>(false);
  const [expensePaymentMethod, setExpensePaymentMethod] = useState<string>('Espèces');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    if (assetToEdit) {
      setInventoryCode(assetToEdit.inventoryCode || '');
      setName(assetToEdit.name || '');
      setCategory(assetToEdit.category || 'Sonorisation & Audio');
      setQuantity(assetToEdit.quantity || 1);
      setAcquisitionDate(assetToEdit.acquisitionDate || todayStr);
      setAcquisitionMode(assetToEdit.acquisitionMode || 'achat_fonds');
      setUnitValue(String(assetToEdit.unitValue ?? ''));
      setChurchFundsShare(
        assetToEdit.churchFundsShare !== undefined ? String(assetToEdit.churchFundsShare) : ''
      );
      setDonorGiftValue(
        assetToEdit.donorGiftValue !== undefined ? String(assetToEdit.donorGiftValue) : ''
      );
      setDonorMemberId(assetToEdit.donorMemberId || '');
      setDonorName(assetToEdit.donorName || '');
      setDonorPhone(assetToEdit.donorPhone || '');
      setIsAnonymousDonor(Boolean(assetToEdit.isAnonymousDonor));
      setSupplierOrOrigin(assetToEdit.supplierOrOrigin || '');
      setInvoiceOrReceiptRef(assetToEdit.invoiceOrReceiptRef || '');
      setOwnerOrLessorMemberId(assetToEdit.ownerOrLessorMemberId || '');
      setOwnerOrLessorName(assetToEdit.ownerOrLessorName || '');
      setOwnerOrLessorPhone(assetToEdit.ownerOrLessorPhone || '');
      setPossessionEndDate(assetToEdit.possessionEndDate || '');
      setRentalAmount(assetToEdit.rentalAmount !== undefined ? String(assetToEdit.rentalAmount) : '');
      setRentalPeriod(assetToEdit.rentalPeriod || 'mois');
      setDispositionLabel(assetToEdit.dispositionLabel || '');
      setDispositionConditions(assetToEdit.dispositionConditions || '');
      setIsReturnedToOwner(Boolean(assetToEdit.isReturnedToOwner));
      setReturnedToOwnerDate(assetToEdit.returnedToOwnerDate || '');
      setCondition(assetToEdit.condition || 'bon');
      setLocation(assetToEdit.location || 'Temple Principal');
      setBranchId(assetToEdit.branchId || 'branch-central');
      setResponsiblePerson(assetToEdit.responsiblePerson || '');
      setResponsibleDepartment(assetToEdit.responsibleDepartment || 'Médias & Communication');
      setBrandModel(assetToEdit.brandModel || '');
      setSerialNumber(assetToEdit.serialNumber || '');
      setWarrantyExpiryDate(assetToEdit.warrantyExpiryDate || '');
      setIsInsured(Boolean(assetToEdit.isInsured));
      setPhotoUrl(assetToEdit.photoUrl || '');
      setNotes(assetToEdit.notes || '');
      setRecordAsTreasuryExpense(false);
    } else {
      setInventoryCode('');
      setName('');
      setCategory('Sonorisation & Audio');
      setQuantity(1);
      setAcquisitionDate(todayStr);
      setAcquisitionMode('achat_fonds');
      setUnitValue('');
      setChurchFundsShare('');
      setDonorGiftValue('');
      setDonorMemberId('');
      setDonorName('');
      setDonorPhone('');
      setIsAnonymousDonor(false);
      setSupplierOrOrigin('');
      setInvoiceOrReceiptRef('');
      setOwnerOrLessorMemberId('');
      setOwnerOrLessorName('');
      setOwnerOrLessorPhone('');
      setPossessionEndDate('');
      setRentalAmount('');
      setRentalPeriod('mois');
      setDispositionLabel('');
      setDispositionConditions('');
      setIsReturnedToOwner(false);
      setReturnedToOwnerDate('');
      setCondition('neuf');
      setLocation('Temple Principal');
      setBranchId(branches[0]?.id || 'branch-central');
      setResponsiblePerson('');
      setResponsibleDepartment('Médias & Communication');
      setBrandModel('');
      setSerialNumber('');
      setWarrantyExpiryDate('');
      setIsInsured(false);
      setPhotoUrl('');
      setNotes('');
      setRecordAsTreasuryExpense(false);
      setExpensePaymentMethod('Espèces');
    }
  }, [isOpen, assetToEdit]);

  useEffect(() => {
    if (!isOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const parsedUnit = Math.max(0, Number(unitValue) || 0);
  const parsedQty = Math.max(1, Math.round(Number(quantity) || 1));
  const totalEstimatedValue = parsedUnit * parsedQty;
  const isExternalDisposition =
    acquisitionMode === 'pret_determine' ||
    acquisitionMode === 'pret_indetermine' ||
    acquisitionMode === 'location' ||
    acquisitionMode === 'autre_mise_a_disposition';
  const parsedRentalAmount = Math.max(0, Number(rentalAmount) || 0);

  const handleSelectDonorMember = (memberId: string) => {
    setDonorMemberId(memberId);
    if (!memberId) return;
    const found = members.find((m) => m.id === memberId);
    if (found) {
      setDonorName(`${found.firstName} ${found.lastName}`);
      setDonorPhone(found.phone || '');
      setIsAnonymousDonor(false);
    }
  };

  const handleSelectOwnerMember = (memberId: string) => {
    setOwnerOrLessorMemberId(memberId);
    if (!memberId) return;
    const found = members.find((m) => m.id === memberId);
    if (found) {
      setOwnerOrLessorName(`${found.firstName} ${found.lastName}`);
      setOwnerOrLessorPhone(found.phone || '');
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setPhotoUrl(dataUrl);
    } catch {
      setErrorMsg("Impossible de charger cette image. Choisissez un fichier JPG ou PNG.");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim()) {
      setErrorMsg("Veuillez indiquer la désignation du bien de l'église.");
      return;
    }
    if (!acquisitionDate) {
      setErrorMsg("Veuillez renseigner la date d'acquisition ou d'entrée.");
      return;
    }
    if (isExternalDisposition && !ownerOrLessorName.trim()) {
      setErrorMsg(
        acquisitionMode === 'location'
          ? 'Veuillez indiquer le nom du loueur / bailleur.'
          : 'Veuillez indiquer le nom du prêteur ou propriétaire du bien.'
      );
      return;
    }
    if (acquisitionMode === 'pret_determine' && !possessionEndDate) {
      setErrorMsg('Pour un prêt à durée déterminée, veuillez renseigner la date de restitution prévue.');
      return;
    }

    const fundsVal =
      acquisitionMode === 'achat_fonds'
        ? totalEstimatedValue
        : acquisitionMode === 'don_mixte'
        ? Math.max(0, Number(churchFundsShare) || 0)
        : 0;

    const giftVal =
      acquisitionMode === 'don_volontaire'
        ? totalEstimatedValue
        : acquisitionMode === 'don_mixte'
        ? Math.max(0, Number(donorGiftValue) || Math.max(0, totalEstimatedValue - fundsVal))
        : 0;

    const isDonationMode =
      acquisitionMode === 'don_volontaire' || acquisitionMode === 'don_mixte';

    const effectiveDonorName = !isDonationMode
      ? undefined
      : isAnonymousDonor
      ? 'Donateur Anonyme (Action de Grâce)'
      : donorName.trim() || 'Fidèle Donateur';

    onSave(
      {
        inventoryCode: inventoryCode.trim() || undefined,
        name: name.trim(),
        category,
        quantity: parsedQty,
        acquisitionDate,
        acquisitionMode,
        unitValue: parsedUnit,
        currency: config.currency || 'FCFA',
        churchFundsShare: fundsVal,
        donorGiftValue: giftVal,
        donorName: effectiveDonorName,
        donorMemberId:
          isDonationMode && !isAnonymousDonor && donorMemberId ? donorMemberId : undefined,
        donorPhone:
          isDonationMode && !isAnonymousDonor ? donorPhone.trim() : undefined,
        isAnonymousDonor: isDonationMode ? isAnonymousDonor : false,
        ownerOrLessorName: isExternalDisposition ? ownerOrLessorName.trim() : undefined,
        ownerOrLessorMemberId:
          isExternalDisposition && ownerOrLessorMemberId ? ownerOrLessorMemberId : undefined,
        ownerOrLessorPhone: isExternalDisposition
          ? ownerOrLessorPhone.trim() || undefined
          : undefined,
        possessionEndDate:
          acquisitionMode === 'pret_determine' ||
          acquisitionMode === 'location' ||
          acquisitionMode === 'autre_mise_a_disposition'
            ? possessionEndDate || undefined
            : undefined,
        rentalAmount: acquisitionMode === 'location' ? parsedRentalAmount : undefined,
        rentalPeriod: acquisitionMode === 'location' ? rentalPeriod : undefined,
        dispositionLabel:
          acquisitionMode === 'autre_mise_a_disposition'
            ? dispositionLabel.trim() || 'Mise à disposition'
            : undefined,
        dispositionConditions: isExternalDisposition
          ? dispositionConditions.trim() || undefined
          : undefined,
        isReturnedToOwner: isExternalDisposition ? isReturnedToOwner : false,
        returnedToOwnerDate:
          isExternalDisposition && isReturnedToOwner
            ? returnedToOwnerDate || todayStr
            : undefined,
        supplierOrOrigin:
          acquisitionMode === 'achat_fonds' || acquisitionMode === 'don_mixte'
            ? supplierOrOrigin.trim() || undefined
            : undefined,
        invoiceOrReceiptRef: invoiceOrReceiptRef.trim() || undefined,
        linkedExpenseId: assetToEdit?.linkedExpenseId,
        condition,
        location: location.trim() || 'Temple Principal',
        branchId: branchId || undefined,
        responsiblePerson: responsiblePerson.trim() || undefined,
        responsibleDepartment: responsibleDepartment || undefined,
        brandModel: brandModel.trim() || undefined,
        serialNumber: serialNumber.trim() || undefined,
        warrantyExpiryDate: warrantyExpiryDate || undefined,
        photoUrl: photoUrl || undefined,
        isInsured,
        activeLoan: assetToEdit?.activeLoan ?? null,
        loanHistory: assetToEdit?.loanHistory ?? [],
        maintenanceLogs: assetToEdit?.maintenanceLogs ?? [],
        notes: notes.trim() || undefined,
      },
      {
        recordAsTreasuryExpense:
          canRecordTreasuryExpense &&
          !assetToEdit &&
          recordAsTreasuryExpense &&
          ((acquisitionMode === 'achat_fonds' || acquisitionMode === 'don_mixte')
            ? fundsVal > 0
            : acquisitionMode === 'location' && parsedRentalAmount > 0),
        expensePaymentMethod,
      }
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-3xl max-h-[92vh] overflow-hidden flex flex-col my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center shrink-0">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {assetToEdit ? 'Modifier le Bien Inventorié' : 'Enregistrer un Nouveau Bien de l’Église'}
              </h2>
              <p className="text-xs text-slate-400">
                Patrimoine, dons volontaires, biens prêtés (durée déterminée ou indéterminée) et locations
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            title="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-800 dark:text-rose-200">
              {errorMsg}
            </div>
          )}

          {/* 1. Mode d'acquisition ou de mise à disposition */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
              Statut, Origine ou Mode de Détention du Bien *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setAcquisitionMode('achat_fonds')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                  acquisitionMode === 'achat_fonds'
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-500 text-slate-900 dark:text-amber-100 ring-1 ring-amber-500'
                    : 'bg-slate-50 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                <Building2
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    acquisitionMode === 'achat_fonds' ? 'text-amber-600' : 'text-slate-400'
                  }`}
                />
                <div>
                  <div className="text-xs font-bold">Fonds de l’Église</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Acheté par la trésorerie
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setAcquisitionMode('don_volontaire')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                  acquisitionMode === 'don_volontaire'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-slate-900 dark:text-emerald-100 ring-1 ring-emerald-500'
                    : 'bg-slate-50 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                <HeartHandshake
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    acquisitionMode === 'don_volontaire' ? 'text-emerald-600' : 'text-slate-400'
                  }`}
                />
                <div>
                  <div className="text-xs font-bold">Don Volontaire</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Offert définitivement à l’église
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setAcquisitionMode('don_mixte')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                  acquisitionMode === 'don_mixte'
                    ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500 text-slate-900 dark:text-indigo-100 ring-1 ring-indigo-500'
                    : 'bg-slate-50 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                <Split
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    acquisitionMode === 'don_mixte' ? 'text-indigo-600' : 'text-slate-400'
                  }`}
                />
                <div>
                  <div className="text-xs font-bold">Co-financé</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Don + Fonds de l’église
                  </div>
                </div>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => setAcquisitionMode('pret_determine')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                  acquisitionMode === 'pret_determine'
                    ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-500 text-slate-900 dark:text-sky-100 ring-1 ring-sky-500'
                    : 'bg-slate-50 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                <Clock
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    acquisitionMode === 'pret_determine' ? 'text-sky-600' : 'text-slate-400'
                  }`}
                />
                <div>
                  <div className="text-xs font-bold">Prêt · Durée Déterminée</div>
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                    Prêté avec date de fin fixée
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setAcquisitionMode('pret_indetermine')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                  acquisitionMode === 'pret_indetermine'
                    ? 'bg-teal-50 dark:bg-teal-950/40 border-teal-500 text-slate-900 dark:text-teal-100 ring-1 ring-teal-500'
                    : 'bg-slate-50 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                <InfinityIcon
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    acquisitionMode === 'pret_indetermine' ? 'text-teal-600' : 'text-slate-400'
                  }`}
                />
                <div>
                  <div className="text-xs font-bold">Prêt · Durée Indéterminée</div>
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                    Mis à disposition sans fin fixée
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setAcquisitionMode('location')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                  acquisitionMode === 'location'
                    ? 'bg-violet-50 dark:bg-violet-950/40 border-violet-500 text-slate-900 dark:text-violet-100 ring-1 ring-violet-500'
                    : 'bg-slate-50 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                <KeyRound
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    acquisitionMode === 'location' ? 'text-violet-600' : 'text-slate-400'
                  }`}
                />
                <div>
                  <div className="text-xs font-bold">Bien Loué / Bail</div>
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                    Location périodique payante
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setAcquisitionMode('autre_mise_a_disposition')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                  acquisitionMode === 'autre_mise_a_disposition'
                    ? 'bg-slate-200/70 dark:bg-slate-800 border-slate-600 text-slate-900 dark:text-white ring-1 ring-slate-500'
                    : 'bg-slate-50 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                <FileText
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    acquisitionMode === 'autre_mise_a_disposition'
                      ? 'text-slate-700 dark:text-slate-200'
                      : 'text-slate-400'
                  }`}
                />
                <div>
                  <div className="text-xs font-bold">Autre Disposition</div>
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                    Dépôt, leasing, partenariat...
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* 2. Identification & Photo */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
            <div className="md:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Désignation précise du bien *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Enceinte active JBL, Lot de 50 chaises, Climatiseur 2CV..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Catégorie *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as AssetCategory)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                >
                  {ASSET_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  {acquisitionMode === 'location'
                    ? 'Date de début de location *'
                    : acquisitionMode === 'pret_determine' || acquisitionMode === 'pret_indetermine'
                    ? 'Date de début du prêt *'
                    : acquisitionMode === 'autre_mise_a_disposition'
                    ? 'Date de mise à disposition *'
                    : 'Date d’acquisition *'}
                </label>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="date"
                    required
                    value={acquisitionDate}
                    onChange={(e) => setAcquisitionDate(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono tabular-nums"
                  />
                </div>
              </div>
            </div>

            {/* Photo Upload */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                Photo du bien
              </label>
              <div className="border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-2 bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center gap-2 min-h-[104px]">
                {photoUrl ? (
                  <div className="relative w-full h-24 rounded-lg overflow-hidden">
                    <img
                      src={photoUrl}
                      alt={name || 'Bien'}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setPhotoUrl('')}
                      className="absolute top-1 right-1 p-1 rounded-md bg-slate-900/80 text-white hover:bg-rose-600 cursor-pointer"
                      title="Retirer la photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <label className="cursor-pointer flex flex-col items-center gap-1 text-center py-2 px-1">
                    <Upload className="w-5 h-5 text-amber-600" />
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      Ajouter une photo
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* 3. Quantité, Valeur & Détails Financiers */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Code Inventaire
                </label>
                <input
                  type="text"
                  value={inventoryCode}
                  onChange={(e) => setInventoryCode(e.target.value)}
                  placeholder="Auto (BIEN-...)"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Quantité *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono tabular-nums"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  {isExternalDisposition
                    ? `Valeur estimée (${config.currency})`
                    : `Valeur / Prix unitaire (${config.currency})`}
                </label>
                <input
                  type="number"
                  min={0}
                  value={unitValue}
                  onChange={(e) => setUnitValue(e.target.value)}
                  placeholder="Ex: 150000"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono tabular-nums"
                />
              </div>

              <div>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  {isExternalDisposition ? 'Valeur sous garde' : 'Valeur Totale Calculée'}
                </span>
                <div className="px-3 py-2 text-xs rounded-xl border border-amber-300/60 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/30 font-mono tabular-nums font-bold text-amber-900 dark:text-amber-300">
                  {formatCurrency(totalEstimatedValue, config.currency)}
                </div>
              </div>
            </div>

            {acquisitionMode === 'don_mixte' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Part payée sur fonds de l’église ({config.currency})
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={churchFundsShare}
                    onChange={(e) => setChurchFundsShare(e.target.value)}
                    placeholder="Montant décaissé par l'église"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Part apportée par don volontaire ({config.currency})
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={donorGiftValue}
                    onChange={(e) => setDonorGiftValue(e.target.value)}
                    placeholder="Valeur du don reçu"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono tabular-nums"
                  />
                </div>
              </div>
            )}

            {/* Donor Info when don_volontaire or don_mixte */}
            {(acquisitionMode === 'don_volontaire' || acquisitionMode === 'don_mixte') && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                    <HeartHandshake className="w-4 h-4" />
                    Informations sur le Donateur
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isAnonymousDonor}
                      onChange={(e) => setIsAnonymousDonor(e.target.checked)}
                      className="rounded border-slate-400 text-emerald-600"
                    />
                    <span>Donateur anonyme</span>
                  </label>
                </div>

                {!isAnonymousDonor && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                        Choisir un membre (optionnel)
                      </label>
                      <select
                        value={donorMemberId}
                        onChange={(e) => handleSelectDonorMember(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        <option value="">-- Donateur externe / saisie libre --</option>
                        {members.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.firstName} {m.lastName} ({m.matricule})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                        Nom complet du donateur *
                      </label>
                      <input
                        type="text"
                        value={donorName}
                        onChange={(e) => setDonorName(e.target.value)}
                        placeholder="Nom & Prénom ou Famille"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                        Téléphone du donateur
                      </label>
                      <input
                        type="text"
                        value={donorPhone}
                        onChange={(e) => setDonorPhone(e.target.value)}
                        placeholder="+225 ..."
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* External Disposition Info (Prêt déterminé, Prêt indéterminé, Location, Autre) */}
            {isExternalDisposition && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span
                    className={`text-xs font-bold flex items-center gap-1.5 ${
                      acquisitionMode === 'location'
                        ? 'text-violet-700 dark:text-violet-300'
                        : acquisitionMode === 'pret_indetermine'
                        ? 'text-teal-700 dark:text-teal-300'
                        : acquisitionMode === 'pret_determine'
                        ? 'text-sky-700 dark:text-sky-300'
                        : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {acquisitionMode === 'location' ? (
                      <KeyRound className="w-4 h-4" />
                    ) : acquisitionMode === 'pret_indetermine' ? (
                      <InfinityIcon className="w-4 h-4" />
                    ) : acquisitionMode === 'pret_determine' ? (
                      <Clock className="w-4 h-4" />
                    ) : (
                      <FileText className="w-4 h-4" />
                    )}
                    <span>
                      {acquisitionMode === 'location'
                        ? 'Détails du Contrat de Location / Bail'
                        : acquisitionMode === 'pret_determine'
                        ? 'Prêt à l’Église — Durée Déterminée'
                        : acquisitionMode === 'pret_indetermine'
                        ? 'Prêt à l’Église — Durée Indéterminée'
                        : 'Mise à Disposition / Dépôt / Leasing'}
                    </span>
                  </span>

                  {assetToEdit && (
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isReturnedToOwner}
                        onChange={(e) => setIsReturnedToOwner(e.target.checked)}
                        className="rounded border-slate-400 text-emerald-600"
                      />
                      <span>Bien restitué au propriétaire / Contrat terminé</span>
                    </label>
                  )}
                </div>

                {acquisitionMode === 'pret_indetermine' && (
                  <div className="p-2.5 rounded-lg bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800/60 text-[11px] text-teal-800 dark:text-teal-200">
                    Bien mis gracieusement à la disposition de l’église sans date de restitution fixée à l’avance (durée indéterminée). Pensez à préciser le propriétaire et les éventuelles conditions de reprise ci-dessous.
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                      Membre prêteur (optionnel)
                    </label>
                    <select
                      value={ownerOrLessorMemberId}
                      onChange={(e) => handleSelectOwnerMember(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="">-- Partenaire / Externe / Saisie libre --</option>
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.firstName} {m.lastName} ({m.matricule})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                      {acquisitionMode === 'location'
                        ? 'Nom du loueur / bailleur *'
                        : 'Nom du prêteur / propriétaire *'}
                    </label>
                    <input
                      type="text"
                      required={isExternalDisposition}
                      value={ownerOrLessorName}
                      onChange={(e) => setOwnerOrLessorName(e.target.value)}
                      placeholder={
                        acquisitionMode === 'location'
                          ? 'Ex: Société AudioLoc / M. Konan'
                          : 'Ex: Frère Yao, Église Sœur, Mairie...'
                      }
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                      Téléphone / Contact
                    </label>
                    <input
                      type="text"
                      value={ownerOrLessorPhone}
                      onChange={(e) => setOwnerOrLessorPhone(e.target.value)}
                      placeholder="+225 ..."
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(acquisitionMode === 'pret_determine' ||
                    acquisitionMode === 'location' ||
                    acquisitionMode === 'autre_mise_a_disposition') && (
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                        {acquisitionMode === 'pret_determine'
                          ? 'Date de restitution / fin prévue *'
                          : 'Date d’échéance / fin du contrat'}
                      </label>
                      <input
                        type="date"
                        required={acquisitionMode === 'pret_determine'}
                        value={possessionEndDate}
                        onChange={(e) => setPossessionEndDate(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                      />
                    </div>
                  )}

                  {acquisitionMode === 'location' && (
                    <>
                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                          Montant du loyer ({config.currency})
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={rentalAmount}
                          onChange={(e) => setRentalAmount(e.target.value)}
                          placeholder="Ex: 150000"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                          Périodicité du loyer
                        </label>
                        <select
                          value={rentalPeriod}
                          onChange={(e) => setRentalPeriod(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <option value="jour">Par jour</option>
                          <option value="semaine">Par semaine</option>
                          <option value="mois">Par mois</option>
                          <option value="trimestre">Par trimestre</option>
                          <option value="annee">Par an</option>
                          <option value="evenement">Par événement / forfait</option>
                        </select>
                      </div>
                    </>
                  )}

                  {acquisitionMode === 'autre_mise_a_disposition' && (
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                        Nature précise (leasing, dépôt...)
                      </label>
                      <input
                        type="text"
                        value={dispositionLabel}
                        onChange={(e) => setDispositionLabel(e.target.value)}
                        placeholder="Ex: Crédit-bail, Dépôt, Partenariat..."
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                    </div>
                  )}

                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                      N° Contrat / Convention / Décharge
                    </label>
                    <div className="relative">
                      <Receipt className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={invoiceOrReceiptRef}
                        onChange={(e) => setInvoiceOrReceiptRef(e.target.value)}
                        placeholder="Ex: BAIL-2026-08 / CONV-01"
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                      />
                    </div>
                  </div>
                </div>

                {assetToEdit && isReturnedToOwner && (
                  <div className="max-w-xs">
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                      Date de restitution effective au propriétaire
                    </label>
                    <input
                      type="date"
                      value={returnedToOwnerDate || todayStr}
                      onChange={(e) => setReturnedToOwnerDate(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                  </div>
                )}

                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                    Clauses, préavis de reprise ou conditions d’entretien
                  </label>
                  <input
                    type="text"
                    value={dispositionConditions}
                    onChange={(e) => setDispositionConditions(e.target.value)}
                    placeholder="Ex: Préavis de 30 jours en cas de reprise, entretien courant assuré par l'église..."
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>

                {!assetToEdit &&
                  canRecordTreasuryExpense &&
                  acquisitionMode === 'location' &&
                  parsedRentalAmount > 0 && (
                    <div className="p-3 rounded-xl bg-violet-50/80 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800/60 flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-violet-900 dark:text-violet-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={recordAsTreasuryExpense}
                          onChange={(e) => setRecordAsTreasuryExpense(e.target.checked)}
                          className="rounded border-violet-500 text-violet-600"
                        />
                        <Coins className="w-4 h-4 text-violet-600 shrink-0" />
                        <span>
                          Comptabiliser ce loyer ({formatCurrency(parsedRentalAmount, config.currency)}) en Trésorerie
                        </span>
                      </label>

                      {recordAsTreasuryExpense && (
                        <select
                          value={expensePaymentMethod}
                          onChange={(e) => setExpensePaymentMethod(e.target.value)}
                          className="px-2.5 py-1.5 text-xs rounded-lg border border-violet-300 dark:border-violet-700 bg-white dark:bg-slate-900 font-medium"
                        >
                          <option value="Espèces">Espèces</option>
                          <option value="Virement Bancaire">Virement Bancaire</option>
                          <option value="Orange Money">Orange Money</option>
                          <option value="Wave">Wave</option>
                          <option value="MTN MoMo">MTN MoMo</option>
                          <option value="Chèque">Chèque</option>
                        </select>
                      )}
                    </div>
                  )}
              </div>
            )}

            {/* Supplier & Invoice Info when achat_fonds or don_mixte */}
            {(acquisitionMode === 'achat_fonds' || acquisitionMode === 'don_mixte') && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                      Fournisseur / Magasin / Notaire
                    </label>
                    <input
                      type="text"
                      value={supplierOrOrigin}
                      onChange={(e) => setSupplierOrOrigin(e.target.value)}
                      placeholder="Nom du fournisseur ou boutique"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                      N° Facture / Reçu / Titre
                    </label>
                    <div className="relative">
                      <Receipt className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={invoiceOrReceiptRef}
                        onChange={(e) => setInvoiceOrReceiptRef(e.target.value)}
                        placeholder="Ex: FAC-2026-042"
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                      />
                    </div>
                  </div>
                </div>

                {!assetToEdit && canRecordTreasuryExpense && (
                  <div className="p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex flex-wrap items-center justify-between gap-3">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={recordAsTreasuryExpense}
                        onChange={(e) => setRecordAsTreasuryExpense(e.target.checked)}
                        className="rounded border-amber-500 text-amber-600"
                      />
                      <Coins className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Comptabiliser aussi cet achat comme dépense en Trésorerie</span>
                    </label>

                    {recordAsTreasuryExpense && (
                      <select
                        value={expensePaymentMethod}
                        onChange={(e) => setExpensePaymentMethod(e.target.value)}
                        className="px-2.5 py-1.5 text-xs rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 font-medium"
                      >
                        <option value="Espèces">Espèces</option>
                        <option value="Virement Bancaire">Virement Bancaire</option>
                        <option value="Orange Money">Orange Money</option>
                        <option value="Wave">Wave</option>
                        <option value="MTN MoMo">MTN MoMo</option>
                        <option value="Chèque">Chèque</option>
                      </select>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 4. Localisation, État & Spécifications Techniques */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                État matériel *
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as AssetCondition)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                {ASSET_CONDITIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Localisation / Salle *
              </label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Ex: Régie Son, Nef, Bureau..."
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Église / Antenne rattachée
              </label>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Responsable / Gardien
              </label>
              <div className="relative">
                <UserCheck className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={responsiblePerson}
                  onChange={(e) => setResponsiblePerson(e.target.value)}
                  placeholder="Nom du responsable"
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Département affecté
              </label>
              <select
                value={responsibleDepartment}
                onChange={(e) => setResponsibleDepartment(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Marque & Modèle
              </label>
              <input
                type="text"
                value={brandModel}
                onChange={(e) => setBrandModel(e.target.value)}
                placeholder="Ex: Yamaha, Behringer, Toyota..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                N° de Série / Immatriculation / Titre
              </label>
              <input
                type="text"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                placeholder="Ex: SN-2026-8841"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Expiration garantie
              </label>
              <input
                type="date"
                value={warrantyExpiryDate}
                onChange={(e) => setWarrantyExpiryDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isInsured}
                  onChange={(e) => setIsInsured(e.target.checked)}
                  className="rounded border-slate-400 text-amber-600"
                />
                <ShieldCheck className="w-4 h-4 text-sky-600" />
                <span>Bien assuré / Titre sécurisé</span>
              </label>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Observations & Notes complémentaires
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Conditions d'utilisation, accessoires inclus, historique..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </div>

          {/* Footer Buttons */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{assetToEdit ? 'Mettre à jour le bien' : 'Enregistrer dans le Patrimoine'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
