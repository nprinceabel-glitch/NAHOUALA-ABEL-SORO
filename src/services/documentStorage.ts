import { CourseDocument, TrainingDocumentType } from '../types';

const DB_NAME = 'midf_documents_db';
const STORE_NAME = 'doc_blobs';
const DB_VERSION = 1;

/**
 * Open IndexedDB safely with fallback
 */
function openDB(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      resolve(null);
      return;
    }

    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        console.warn('IndexedDB not accessible, falling back to storage.');
        resolve(null);
      };
    } catch {
      resolve(null);
    }
  });
}

/**
 * Store file base64 data url in IndexedDB or localStorage fallback
 */
export async function storeDocumentBlob(id: string, dataUrl: string): Promise<void> {
  const db = await openDB();
  if (db) {
    return new Promise((resolve, reject) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.put({ id, dataUrl, updatedAt: Date.now() });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      } catch (err) {
        reject(err);
      }
    });
  }

  // Fallback to localStorage if under safe size (< 2MB)
  try {
    if (dataUrl.length < 2_500_000) {
      localStorage.setItem(`midf_blob_${id}`, dataUrl);
    }
  } catch (e) {
    console.warn('LocalStorage quota limit reached for file blob:', e);
  }
}

/**
 * Retrieve file base64 data url from IndexedDB or localStorage
 */
export async function getDocumentBlob(id: string): Promise<string | null> {
  const db = await openDB();
  if (db) {
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(id);
        req.onsuccess = () => {
          if (req.result && req.result.dataUrl) {
            resolve(req.result.dataUrl);
          } else {
            // Check fallback
            resolve(localStorage.getItem(`midf_blob_${id}`));
          }
        };
        req.onerror = () => {
          resolve(localStorage.getItem(`midf_blob_${id}`));
        };
      } catch {
        resolve(localStorage.getItem(`midf_blob_${id}`));
      }
    });
  }

  return localStorage.getItem(`midf_blob_${id}`);
}

/**
 * Delete file blob from storage
 */
export async function deleteDocumentBlob(id: string): Promise<void> {
  const db = await openDB();
  if (db) {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
    } catch (e) {
      console.warn('Error deleting from indexedDB:', e);
    }
  }
  try {
    localStorage.removeItem(`midf_blob_${id}`);
  } catch {}
}

/**
 * Format file size into readable text (Ko, Mo)
 */
export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 Ko';
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

/**
 * Detect file extension / format type
 */
export function detectFileType(fileName: string, mimeType?: string): 'pdf' | 'doc' | 'docx' | 'autre' {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.pdf') || mimeType === 'application/pdf') return 'pdf';
  if (lower.endsWith('.docx') || mimeType?.includes('wordprocessingml')) return 'docx';
  if (lower.endsWith('.doc') || mimeType?.includes('msword')) return 'doc';
  return 'autre';
}

/**
 * Generate a styled MS Word compatible document (.doc/.docx HTML container)
 */
export function generateWordDocumentContent(
  title: string,
  type: TrainingDocumentType,
  programTitle: string,
  description?: string,
  dueDate?: string
): string {
  const isHomework = type === 'devoir' || type === 'exercice' || type === 'examen';

  return `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
  <meta charset="utf-8">
  <title>${title}</title>
  <style>
    body { font-family: 'Calibri', 'Arial', sans-serif; font-size: 11pt; line-height: 1.5; color: #1e293b; margin: 40px; }
    .header { border-bottom: 2px solid #b45309; padding-bottom: 15px; margin-bottom: 25px; }
    .church-title { font-size: 14pt; font-weight: bold; color: #b45309; text-transform: uppercase; margin: 0; }
    .subtitle { font-size: 10pt; color: #64748b; margin-top: 4px; }
    .doc-badge { display: inline-block; background: ${isHomework ? '#fef3c7' : '#e0f2fe'}; color: ${isHomework ? '#92400e' : '#0369a1'}; padding: 4px 10px; font-weight: bold; border-radius: 4px; font-size: 9pt; margin-top: 8px; }
    h1 { font-size: 16pt; color: #0f172a; margin-top: 20px; }
    .meta-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px 16px; margin: 20px 0; }
    .section-title { font-size: 12pt; font-weight: bold; color: #0f172a; border-left: 4px solid #f59e0b; padding-left: 8px; margin-top: 25px; }
    .line-rule { border-bottom: 1px dashed #cbd5e1; height: 35px; margin: 5px 0; }
    .footer { margin-top: 50px; padding-top: 15px; border-top: 1px solid #e2e8f0; font-size: 9pt; color: #94a3b8; text-align: center; }
  </style>
</head>
<body>
  <div class="header">
    <p class="church-title">Mission Internationale de la Délivrance par la Foi (MIDF)</p>
    <p class="subtitle">Institut Biblique & Centre de Formation des Disciples • Direction Académique</p>
    <span class="doc-badge">${isHomework ? 'DEVOIR & TRAVAIL PRATIQUE' : 'SUPPORT OFFICIEL DE COURS'}</span>
  </div>

  <h1>${title}</h1>
  <p style="font-size: 11pt; color: #475569;">Programme : <strong>${programTitle}</strong></p>

  <div class="meta-box">
    <table style="width: 100%; border-collapse: collapse; font-size: 10pt;">
      <tr>
        <td style="width: 50%; padding: 4px 0;"><strong>Type :</strong> ${type.toUpperCase()}</td>
        <td style="width: 50%; padding: 4px 0;"><strong>Date d'émission :</strong> ${new Date().toLocaleDateString('fr-FR')}</td>
      </tr>
      ${dueDate ? `<tr><td colspan="2" style="padding: 4px 0; color: #dc2626;"><strong>DATE LIMITE DE REMISE :</strong> ${dueDate}</td></tr>` : ''}
      ${description ? `<tr><td colspan="2" style="padding: 6px 0; color: #334155;"><strong>Consignes / Objectifs :</strong><br/>${description}</td></tr>` : ''}
    </table>
  </div>

  ${isHomework ? `
  <div class="section-title">Partie I : Questions Doctrinales et Bibliques</div>
  <p>1. Définissez à la lumière des Écritures le principe fondamental abordé dans ce cours et donnez deux versets d'appui.</p>
  <div class="line-rule"></div>
  <div class="line-rule"></div>
  <div class="line-rule"></div>

  <p>2. Quels sont les trois obstacles majeurs identifiés et comment le croyant peut-il les surmonter par la foi et la prière ?</p>
  <div class="line-rule"></div>
  <div class="line-rule"></div>
  <div class="line-rule"></div>

  <div class="section-title">Partie II : Étude de Cas & Application Pratique Personnelle</div>
  <p>Décrivez une situation concrète issue de votre vie personnelle, de votre ministère ou de votre cellule de prière, et détaillez les étapes de foi appliquées :</p>
  <div class="line-rule"></div>
  <div class="line-rule"></div>
  <div class="line-rule"></div>
  <div class="line-rule"></div>

  <div class="section-title">Partie III : Sujet de Prière & Déclaration Prophétique</div>
  <p>Rédigez votre prière de consécration et de proclamation spirituelle pour sceller l'enseignement reçu :</p>
  <div class="line-rule"></div>
  <div class="line-rule"></div>
  ` : `
  <div class="section-title">Introduction & Contexte Théologique</div>
  <p>Ce document constitue le support pédagogique de référence préparé par le corps pastoral de la MIDF pour accompagner l'édification spirituelle des apprenants.</p>
  <p>« Toute Écriture est inspirée de Dieu, et utile pour enseigner, pour convaincre, pour corriger, pour instruire dans la justice. » (2 Timothée 3:16)</p>

  <div class="section-title">Points Clés de l'Enseignement</div>
  <ul>
    <li><strong>Révélation de la Parole :</strong> Méditation active des passages bibliques de référence.</li>
    <li><strong>Autorité Spirituelle :</strong> Comprendre et activer les armes spirituelles données à l'Église.</li>
    <li><strong>Discipline de Vie Chrétienne :</strong> Prière constante, jeûne, sanctification et témoignage personnel.</li>
    <li><strong>Transmission & Ministère :</strong> Former d'autres disciples selon 2 Timothée 2:2.</li>
  </ul>

  <div class="section-title">Recommandations pour l'Apprenant</div>
  <p>${description || 'Prenez soin de réviser chaque semaine les points étudiés et de tenir un carnet personnel de méditation.'}</p>
  `}

  <div class="footer">
    <p>MIDF — Institut Biblique & Académie Spirituelle • Document réservé à l'usage pédagogique interne.</p>
  </div>
</body>
</html>`;
}

/**
 * Generate PDF fallback downloadable HTML/data for instant preview & download
 */
export function generatePdfDocumentContent(
  title: string,
  type: TrainingDocumentType,
  programTitle: string,
  description?: string,
  dueDate?: string
): string {
  const isHomework = type === 'devoir' || type === 'exercice' || type === 'examen';

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>${title} - MIDF</title>
  <style>
    @page { size: A4; margin: 15mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; line-height: 1.6; margin: 0; padding: 24px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #f59e0b; padding-bottom: 16px; margin-bottom: 24px; }
    .church-name { font-size: 18px; font-weight: 800; color: #b45309; text-transform: uppercase; letter-spacing: 0.5px; }
    .church-sub { font-size: 12px; color: #64748b; }
    .badge { display: inline-block; padding: 4px 12px; font-size: 11px; font-weight: bold; border-radius: 6px; background: ${isHomework ? '#fef3c7' : '#eff6ff'}; color: ${isHomework ? '#b45309' : '#1d4ed8'}; }
    h1 { font-size: 22px; color: #0f172a; margin: 12px 0 6px 0; }
    .program-tag { font-size: 13px; color: #d97706; font-weight: 600; margin-bottom: 16px; }
    .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 16px 0; font-size: 13px; }
    .section-head { font-size: 14px; font-weight: 700; color: #0f172a; border-left: 4px solid #f59e0b; padding-left: 8px; margin: 24px 0 10px 0; }
    .write-box { border: 1px dashed #cbd5e1; border-radius: 6px; height: 90px; margin: 10px 0 16px 0; background: #fff; }
    .footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8; text-align: center; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="church-name">Mission Internationale de la Délivrance par la Foi</div>
      <div class="church-sub">Direction Académique & Institut Biblique Béthel</div>
    </div>
    <div class="badge">${isHomework ? 'DEVOIR / TRAVAIL PRATIQUE' : 'SUPPORT OFFICIEL DE COURS'}</div>
  </div>

  <h1>${title}</h1>
  <div class="program-tag">Programme : ${programTitle}</div>

  <div class="card">
    <div style="display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px;">
      <div><strong>Catégorie :</strong> ${type.toUpperCase()}</div>
      <div><strong>Date :</strong> ${new Date().toLocaleDateString('fr-FR')}</div>
      ${dueDate ? `<div style="color: #dc2626; font-weight: bold;">Date Limite de Remise : ${dueDate}</div>` : ''}
    </div>
    ${description ? `<div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid #e2e8f0;"><strong>Consignes & Objectifs :</strong><br/>${description}</div>` : ''}
  </div>

  <div class="section-head">I. Contenu Théologique & Directives</div>
  <p>« Que ce livre de la loi ne s'éloigne point de ta bouche; médite-le jour et nuit, pour agir fidèlement selon tout ce qui y est écrit; car c'est alors que tu auras du succès dans tes entreprises. » (Josué 1:8)</p>
  <p>Ce document est destiné aux étudiants et serviteurs engagés dans la formation. Il synthétise les enseignements dispensés et pose les fondements de la mise en pratique apostolique.</p>

  ${isHomework ? `
  <div class="section-head">II. Exercices & Travail de Réflexion à Rendre</div>
  <p><strong>Exercice 1 :</strong> Exposez en vos propres mots les clés spirituelles vues en cours et citez au moins 2 versets bibliques de référence.</p>
  <div class="write-box"></div>

  <p><strong>Exercice 2 :</strong> Analysez un cas pratique rencontré dans votre vie ou ministère et décrivez votre démarche de prière et de foi.</p>
  <div class="write-box"></div>

  <p><strong>Exercice 3 :</strong> Rédigez un sujet de prière précis issu de cette leçon pour votre cellule ou votre famille.</p>
  <div class="write-box"></div>
  ` : `
  <div class="section-head">II. Synthèse des Modules et Thèmes Clés</div>
  <ul>
    <li><strong>Enracinement dans la Parole :</strong> Connaître la vérité pour briser toute captivité (Jean 8:32).</li>
    <li><strong>Vie de Sanctification :</strong> Préserver sa délivrance et marcher sous l'onction du Saint-Esprit.</li>
    <li><strong>Impact Communautaire :</strong> Devenir un bâtisseur au sein du corps de Christ.</li>
  </ul>
  `}

  <div class="footer">
    <p>© MIDF - Tous droits réservés. Cursus Académique et Spirituel.</p>
  </div>
</body>
</html>`;
}

/**
 * Triggers a real browser download for a CourseDocument
 */
export async function downloadCourseDocument(doc: CourseDocument, programTitle = 'Formation MIDF'): Promise<void> {
  let fileData = doc.fileData;

  if (!fileData) {
    fileData = await getDocumentBlob(doc.id) || undefined;
  }

  if (fileData && fileData.startsWith('data:')) {
    // Direct download from data URL
    const a = document.createElement('a');
    a.href = fileData;
    a.download = doc.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return;
  }

  // If no binary data is attached (e.g. preloaded samples), generate a clean downloadable file!
  if (doc.fileType === 'docx' || doc.fileType === 'doc') {
    const wordHtml = generateWordDocumentContent(doc.title, doc.type, programTitle, doc.description, doc.dueDate);
    const blob = new Blob(['\ufeff', wordHtml], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.fileName.endsWith('.doc') || doc.fileName.endsWith('.docx') ? doc.fileName : `${doc.fileName}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return;
  }

  // Default to PDF / HTML-PDF
  const pdfHtml = generatePdfDocumentContent(doc.title, doc.type, programTitle, doc.description, doc.dueDate);
  const blob = new Blob([pdfHtml], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  // If user requested PDF, downloading this HTML file with .html will open in browser with instant "Ctrl+P / Imprimer en PDF" styling
  a.download = doc.fileName.endsWith('.html') || doc.fileName.endsWith('.pdf') ? doc.fileName.replace(/\.pdf$/, '.html') : `${doc.fileName}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Default sample documents attached to standard MIDF programs
 */
export function getInitialDocumentsForProgram(programId: string): CourseDocument[] {
  if (programId === 'prog-1') {
    return [
      {
        id: 'doc-deliv-1',
        programId: 'prog-1',
        moduleId: 'mod-1-1',
        title: 'Manuel Fondamental de Délivrance & Victoire en Christ',
        type: 'cours',
        fileType: 'pdf',
        fileName: 'MIDF_Manuel_Complet_Delivrance.pdf',
        fileSize: 1420000, // ~1.4 Mo
        uploadedAt: '2024-09-10T10:00:00.000Z',
        description: 'Manuel complet d\'étude pour le cursus de délivrance : bases théologiques, autorité du croyant et clés pratiques.',
        authorOrInstructor: 'Dr. Emmanuel Kouassi'
      },
      {
        id: 'doc-deliv-2',
        programId: 'prog-1',
        moduleId: 'mod-1-2',
        title: 'Devoir N°1 : Diagnostic Spirituel & Racines Familiales',
        type: 'devoir',
        fileType: 'docx',
        fileName: 'Devoir_N1_Diagnostic_Portes_Acces.docx',
        fileSize: 68000, // 68 Ko
        uploadedAt: '2024-09-14T14:30:00.000Z',
        dueDate: '2024-10-15',
        description: 'Travail pratique à rédiger et à remettre avant le 15 Octobre. Identifier les portes d\'accès et formuler les prières de renonciation.',
        authorOrInstructor: 'Pasteur Référent'
      },
      {
        id: 'doc-deliv-3',
        programId: 'prog-1',
        moduleId: 'mod-1-3',
        title: 'Fiche Mémo : Les 12 Déclarations d\'Autorité Spirituelle',
        type: 'support',
        fileType: 'pdf',
        fileName: 'Fiche_Pratique_12_Declarations_Autorite.pdf',
        fileSize: 420000, // 420 Ko
        uploadedAt: '2024-09-18T09:15:00.000Z',
        description: 'Support de prière matinale et proclamation prophétique quotidienne pour les apprenants.',
        authorOrInstructor: 'Équipe d\'Intercession'
      },
      {
        id: 'doc-deliv-4',
        programId: 'prog-1',
        moduleId: 'mod-1-4',
        title: 'Étude de Cas & Examen d\'Assimilation Finale',
        type: 'examen',
        fileType: 'docx',
        fileName: 'Examen_Pratique_Dossier_Delivrance.docx',
        fileSize: 95000, // 95 Ko
        uploadedAt: '2024-09-20T11:00:00.000Z',
        dueDate: '2024-11-01',
        description: 'Évaluation certificative pour valider le niveau 2 de l\'École de Délivrance.',
        authorOrInstructor: 'Collège Pastoral'
      }
    ];
  }

  if (programId === 'prog-2') {
    return [
      {
        id: 'doc-fond-1',
        programId: 'prog-2',
        moduleId: 'mod-2-1',
        title: 'Livret du Disciple : Le Salut et la Nouvelle Vie',
        type: 'cours',
        fileType: 'pdf',
        fileName: 'Livret_Disciple_Nouveau_Converti.pdf',
        fileSize: 980000, // 980 Ko
        uploadedAt: '2024-08-01T08:00:00.000Z',
        description: 'Guide d\'accueil et d\'édification pour affirmer sa foi en Jésus-Christ.',
        authorOrInstructor: 'Pasteur Assistant'
      },
      {
        id: 'doc-fond-2',
        programId: 'prog-2',
        moduleId: 'mod-2-1',
        title: 'Devoir Hebdomadaire : Méditation sur Jean 3 et Éphésiens 2',
        type: 'devoir',
        fileType: 'docx',
        fileName: 'Devoir_Assimilation_Nouvelle_Naissance.docx',
        fileSize: 45000, // 45 Ko
        uploadedAt: '2024-08-05T16:00:00.000Z',
        dueDate: '2024-09-25',
        description: 'Questionnaire de révision à remplir après lecture des chapitres indiqués.',
        authorOrInstructor: 'Enseignant Discipulat'
      },
      {
        id: 'doc-fond-3',
        programId: 'prog-2',
        title: 'Tableau Comparatif du Baptême d\'Eau et de Saint-Esprit',
        type: 'support',
        fileType: 'pdf',
        fileName: 'Synthese_Les_Baptemes_MIDF.pdf',
        fileSize: 310000, // 310 Ko
        uploadedAt: '2024-08-12T10:30:00.000Z',
        description: 'Fiche d\'aide doctrinale préparatoire au baptême par immersion.',
        authorOrInstructor: 'Comité de Baptême'
      }
    ];
  }

  return [];
}

/**
 * Exporte une fiche de devoir, support ou examen de façon unique (format JSON autonome avec métadonnées et contenu)
 */
export async function exportSingleDocumentFile(doc: CourseDocument, programTitle = 'Formation Église'): Promise<void> {
  let fileData = doc.fileData;
  if (!fileData) {
    fileData = (await getDocumentBlob(doc.id)) || undefined;
  }

  const exportPayload = {
    version: '1.0',
    type: 'ges-single-course-document',
    exportedAt: new Date().toISOString(),
    programTitle,
    document: {
      title: doc.title,
      type: doc.type,
      fileType: doc.fileType,
      fileName: doc.fileName,
      fileSize: doc.fileSize,
      description: doc.description || '',
      dueDate: doc.dueDate || '',
      targetAudience: doc.targetAudience || '',
      authorOrInstructor: doc.authorOrInstructor || '',
      maxScore: doc.maxScore,
      coefficient: doc.coefficient,
      instructions: doc.instructions,
      fileData: fileData || '',
    },
  };

  const jsonString = JSON.stringify(exportPayload, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const cleanName = doc.title.toLowerCase().replace(/[^a-z0-9_-]/g, '_').slice(0, 40);
  const a = document.createElement('a');
  a.href = url;
  a.download = `fiche_${doc.type}_${cleanName}.ges-doc.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Importe un fichier de document unique (.ges-doc.json) dans un programme cible
 */
export async function importSingleDocumentFromJson(
  jsonText: string,
  targetProgramId: string
): Promise<Omit<CourseDocument, 'id' | 'uploadedAt'>> {
  const parsed = JSON.parse(jsonText);
  const docPayload = parsed.document || parsed;

  if (!docPayload.title) {
    throw new Error('Format de document invalide : titre manquant.');
  }

  let finalFileData = docPayload.fileData;
  const docType: TrainingDocumentType = ['cours', 'devoir', 'support', 'exercice', 'examen'].includes(docPayload.type)
    ? docPayload.type
    : 'cours';

  return {
    programId: targetProgramId,
    title: docPayload.title,
    type: docType,
    fileType: docPayload.fileType || 'pdf',
    fileName: docPayload.fileName || `${docPayload.title}.pdf`,
    fileSize: docPayload.fileSize || 50000,
    fileData: finalFileData,
    description: docPayload.description || '',
    dueDate: docPayload.dueDate || '',
    targetAudience: docPayload.targetAudience || 'Tous les apprenants',
    authorOrInstructor: docPayload.authorOrInstructor || '',
    maxScore: docPayload.maxScore ? Number(docPayload.maxScore) : undefined,
    coefficient: docPayload.coefficient ? Number(docPayload.coefficient) : undefined,
    instructions: docPayload.instructions || '',
  };
}

