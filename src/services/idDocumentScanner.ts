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

export interface ScanIdDocumentResult {
  success: boolean;
  data?: ExtractedIdData;
  error?: string;
  appliedSummary?: string[];
}

export async function scanIdDocument(
  rectoImage?: string,
  versoImage?: string
): Promise<ScanIdDocumentResult> {
  if (!rectoImage && !versoImage) {
    return {
      success: false,
      error: "Veuillez fournir au moins une photo (recto ou verso) de la pièce d'identité.",
    };
  }

  try {
    const res = await fetch('/api/id-document/scan', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        rectoImage,
        versoImage,
      }),
    });

    const json = await res.json();
    if (!res.ok || !json.success) {
      return {
        success: false,
        error: json.error || "Échec de l'analyse de la pièce d'identité par l'IA.",
      };
    }

    const data: ExtractedIdData = json.data;
    const appliedSummary: string[] = [];

    if (data.lastName) appliedSummary.push(`Nom : ${data.lastName}`);
    if (data.firstName) appliedSummary.push(`Prénom(s) : ${data.firstName}`);
    if (data.birthDate) appliedSummary.push(`Né(e) le : ${data.birthDate}`);
    if (data.birthPlace) appliedSummary.push(`À : ${data.birthPlace}`);
    if (data.gender) appliedSummary.push(`Genre : ${data.gender === 'M' ? 'Masculin' : 'Féminin'}`);
    if (data.idDocumentType) appliedSummary.push(`Type : ${data.idDocumentType}`);
    if (data.idDocumentNumber) appliedSummary.push(`N° pièce : ${data.idDocumentNumber}`);
    if (data.nationality) appliedSummary.push(`Nationalité : ${data.nationality}`);
    if (data.profession) appliedSummary.push(`Profession : ${data.profession}`);
    if (data.city) appliedSummary.push(`Ville : ${data.city}`);
    if (data.address) appliedSummary.push(`Adresse : ${data.address}`);

    return {
      success: true,
      data,
      appliedSummary,
    };
  } catch (err: any) {
    console.error('Scan ID Document service error:', err);
    return {
      success: false,
      error: err?.message || "Impossible de contacter le service d'analyse IA. Vérifiez votre connexion.",
    };
  }
}
