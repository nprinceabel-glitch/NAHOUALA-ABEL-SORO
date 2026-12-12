import { ScannedDocumentDomain } from '../types';

export interface ExtractedMemberFields {
  firstName?: string;
  lastName?: string;
  gender?: 'M' | 'F';
  birthDate?: string;
  birthPlace?: string;
  nationality?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  profession?: string;
  maritalStatus?: string;
  idDocumentType?: 'CNI' | 'Permis de conduire' | 'Passeport' | 'Carte CMU' | 'Autre';
  idDocumentTypeOther?: string;
  idDocumentNumber?: string;
  isBaptized?: boolean;
  baptismDate?: string;
  baptismLocation?: string;
  baptismOfficiant?: string;
  originChurchName?: string;
  originCity?: string;
  pastoralNotes?: string;
}

export interface ExtractedContributionFields {
  donorName?: string;
  amount?: number;
  currency?: string;
  type?: string;
  paymentMethod?: string;
  transactionRef?: string;
  date?: string;
  serviceOrCulte?: string;
  notes?: string;
}

export interface ExtractedExpenseFields {
  title?: string;
  category?: string;
  amount?: number;
  currency?: string;
  date?: string;
  paymentMethod?: string;
  beneficiary?: string;
  receiptRef?: string;
  serviceOrOccasion?: string;
  notes?: string;
}

export interface ExtractedAssetFields {
  name?: string;
  category?: string;
  quantity?: number;
  acquisitionDate?: string;
  acquisitionMode?:
    | 'achat_fonds'
    | 'don_volontaire'
    | 'don_mixte'
    | 'pret_determine'
    | 'pret_indetermine'
    | 'location'
    | 'autre_mise_a_disposition';
  unitValue?: number;
  currency?: string;
  donorName?: string;
  ownerOrLessorName?: string;
  ownerOrLessorPhone?: string;
  possessionEndDate?: string;
  rentalAmount?: number;
  rentalPeriod?: string;
  dispositionLabel?: string;
  dispositionConditions?: string;
  supplierOrOrigin?: string;
  invoiceOrReceiptRef?: string;
  brandModel?: string;
  serialNumber?: string;
  location?: string;
  notes?: string;
}

export interface ExtractedPastoralCareFields {
  memberName?: string;
  date?: string;
  counselorName?: string;
  sessionType?: string;
  spiritualIssues?: string;
  interviewNotes?: string;
  scripturesGiven?: string;
  followUpRecommendations?: string;
}

export interface ExtractedEventFields {
  title?: string;
  category?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  location?: string;
  preacherOrHost?: string;
  theme?: string;
  biblePassage?: string;
  description?: string;
}

export interface ExtractedGeneralDocumentFields {
  title?: string;
  documentType?: string;
  referenceNumber?: string;
  date?: string;
  authorOrIssuer?: string;
  recipientOrSubject?: string;
  keyDetails?: string;
}

export interface UniversalDocumentScanResult {
  detectedDomain: ScannedDocumentDomain;
  documentCategory: string;
  documentTitle: string;
  confidence: 'haute' | 'moyenne' | 'faible';
  summary: string;
  member: ExtractedMemberFields;
  contribution: ExtractedContributionFields;
  expense: ExtractedExpenseFields;
  asset: ExtractedAssetFields;
  pastoralCare: ExtractedPastoralCareFields;
  event: ExtractedEventFields;
  generalDocument: ExtractedGeneralDocumentFields;
}

const MAX_FILE_SIZE_BYTES = 12 * 1024 * 1024; // 12 MB
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
]);

export async function prepareScannableFile(file: File): Promise<{
  dataUrl: string;
  mimeType: string;
  fileName: string;
  fileSize: number;
}> {
  if (!file) {
    throw new Error('Aucun fichier sélectionné.');
  }

  const normalizedType = (file.type || '').toLowerCase();
  const isPdf = normalizedType === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const isImage = normalizedType.startsWith('image/') || /\.(jpe?g|png|webp|gif)$/i.test(file.name);

  if (!isPdf && !isImage) {
    throw new Error('Format non supporté. Utilisez une image (JPG, PNG, WebP) ou un fichier PDF.');
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('Fichier trop volumineux (maximum 12 Mo).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Impossible de lire le fichier sélectionné.'));
    reader.readAsDataURL(file);
  });

  if (isPdf) {
    return {
      dataUrl: rawDataUrl,
      mimeType: 'application/pdf',
      fileName: file.name,
      fileSize: file.size,
    };
  }

  // Compress/resize raster image cleanly while preserving OCR legibility (max 1600px)
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const MAX_DIM = 1600;
      let width = img.width;
      let height = img.height;

      if (width > MAX_DIM || height > MAX_DIM) {
        if (width >= height) {
          height = Math.round((height * MAX_DIM) / width);
          width = MAX_DIM;
        } else {
          width = Math.round((width * MAX_DIM) / height);
          height = MAX_DIM;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({
          dataUrl: rawDataUrl,
          mimeType: ALLOWED_MIME_TYPES.has(normalizedType) ? normalizedType : 'image/jpeg',
          fileName: file.name,
          fileSize: file.size,
        });
        return;
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      const outDataUrl = canvas.toDataURL('image/jpeg', 0.88);
      const approxBytes = Math.round((outDataUrl.length * 3) / 4);
      resolve({
        dataUrl: outDataUrl,
        mimeType: 'image/jpeg',
        fileName: file.name,
        fileSize: approxBytes,
      });
    };
    img.onerror = () => {
      resolve({
        dataUrl: rawDataUrl,
        mimeType: ALLOWED_MIME_TYPES.has(normalizedType) ? normalizedType : 'image/jpeg',
        fileName: file.name,
        fileSize: file.size,
      });
    };
    img.src = rawDataUrl;
  });
}

export async function analyzeUniversalDocument(params: {
  fileDataUrl: string;
  secondaryFileDataUrl?: string;
  domainHint?: ScannedDocumentDomain | 'auto';
  fileName?: string;
}): Promise<{ success: boolean; data?: UniversalDocumentScanResult; error?: string }> {
  try {
    const response = await fetch('/api/documents/scan', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fileDataUrl: params.fileDataUrl,
        secondaryFileDataUrl: params.secondaryFileDataUrl,
        domainHint: params.domainHint || 'auto',
        fileName: params.fileName || '',
      }),
    });

    const json = await response.json();
    if (!response.ok || !json.success) {
      return {
        success: false,
        error: json.error || "Impossible d'analyser ce document.",
      };
    }

    return {
      success: true,
      data: json.data as UniversalDocumentScanResult,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Erreur réseau lors de la lecture du document.',
    };
  }
}
