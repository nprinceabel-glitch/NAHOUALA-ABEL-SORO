import { Member, MemberStatus, Department } from '../types';

export interface ParsedVoiceMemberFields {
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
  profession?: string;
  city?: string;
  address?: string;
  emergencyContact?: string;
  prayerRequests?: string;
  pastoralNotes?: string;
  gender?: 'M' | 'F';
  maritalStatus?: 'Célibataire' | 'Marié(e)' | 'Veuf/Veuve' | 'Autre';
  status?: MemberStatus;
  department?: Department;
  isBaptized?: boolean;
  isFromAnotherChurch?: boolean;
  originChurchName?: string;
  originCity?: string;
  departureReason?: string;
  originContactPerson?: string;
  stayDuration?: string;
}

/**
 * Parses spoken French sentences to extract member fields.
 * Handles patterns such as:
 * - "Nom: Kouassi" or "Nom de famille Diallo"
 * - "Prénom: Jean-Marc"
 * - "Téléphone: 07 08 09 10 11"
 * - "Email: jean@gmail.com"
 * - "Profession: Enseignant"
 * - "Ville: Abidjan", "Quartier: Angré"
 * - "Genre: Homme" / "Femme"
 * - "Statut: Membre actif"
 * - "Église d'origine: Assemblée de Dieu"
 */
export function parseVoiceInputToMemberFields(rawSpeech: string): {
  fields: ParsedVoiceMemberFields;
  matchedTags: string[];
} {
  const text = rawSpeech.trim();
  const fields: ParsedVoiceMemberFields = {};
  const matchedTags: string[] = [];

  if (!text) return { fields, matchedTags };

  // Helper regex pattern matcher
  const extractWithKeywords = (keywords: string[]): string | undefined => {
    for (const kw of keywords) {
      // Regex looking for keyword followed by optional colon/dash and then content until next keyword or end
      const regex = new RegExp(`(?:${kw})\\s*(?::|est|-)?\\s+([^,.;]+)`, 'i');
      const match = text.match(regex);
      if (match && match[1]) {
        return match[1].trim();
      }
    }
    return undefined;
  };

  // 1. Prénom
  const extractedFirstName = extractWithKeywords(['prénom', 'prenom', 'mon prénom est', 'son prénom est']);
  if (extractedFirstName) {
    fields.firstName = capitalizeWords(extractedFirstName);
    matchedTags.push(`Prénom : ${fields.firstName}`);
  }

  // 2. Nom
  const extractedLastName = extractWithKeywords(['nom de famille', 'nom', 'son nom est']);
  if (extractedLastName && extractedLastName.toLowerCase() !== extractedFirstName?.toLowerCase()) {
    fields.lastName = extractedLastName.toUpperCase();
    matchedTags.push(`Nom : ${fields.lastName}`);
  }

  // 3. Téléphone
  const phoneMatch = text.match(/(?:téléphone|telephone|contact|numéro|numero|tel)\s*(?::|est|-)?\s*([+0-9\s-]{8,20})/i) ||
                     text.match(/(?:\+?[0-9]{2,4}\s?)?(?:0[1-9][\s.-]?[0-9]{2}[\s.-]?[0-9]{2}[\s.-]?[0-9]{2}[\s.-]?[0-9]{2})/);
  if (phoneMatch) {
    const rawNum = (phoneMatch[1] || phoneMatch[0]).replace(/[^\d+]/g, ' ').replace(/\s+/g, ' ').trim();
    if (rawNum.length >= 8) {
      fields.phone = rawNum;
      matchedTags.push(`Téléphone : ${fields.phone}`);
    }
  }

  // 4. Email
  const emailMatch = text.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9._-]+)/i) ||
                    text.match(/(?:email|e-mail|courriel|adresse email)\s*(?::|est|-)?\s*([a-zA-Z0-9._-]+(?:\s*(?:arobase|at)\s*[a-zA-Z0-9._-]+(?:\s*(?:point|dot)\s*[a-zA-Z]{2,}))?)/i);
  if (emailMatch) {
    let cleanEmail = emailMatch[1] || emailMatch[0];
    cleanEmail = cleanEmail.replace(/\s*arobase\s*/gi, '@').replace(/\s*point\s*/gi, '.').replace(/\s+/g, '');
    if (cleanEmail.includes('@')) {
      fields.email = cleanEmail.toLowerCase();
      matchedTags.push(`Email : ${fields.email}`);
    }
  }

  // 5. Profession
  const extractedProfession = extractWithKeywords(['profession', 'métier', 'metier', 'travail', 'travaille comme']);
  if (extractedProfession) {
    fields.profession = capitalizeWords(extractedProfession);
    matchedTags.push(`Profession : ${fields.profession}`);
  }

  // 6. Ville
  const extractedCity = extractWithKeywords(['ville de', 'ville', 'habite à', 'habite a', 'commune de', 'commune']);
  if (extractedCity) {
    fields.city = capitalizeWords(extractedCity);
    matchedTags.push(`Ville : ${fields.city}`);
  }

  // 7. Quartier / Adresse
  const extractedAddress = extractWithKeywords(['quartier', 'adresse', 'domicile', 'résidence', 'residence']);
  if (extractedAddress) {
    fields.address = capitalizeWords(extractedAddress);
    matchedTags.push(`Adresse : ${fields.address}`);
  }

  // 8. Contact urgence
  const extractedUrgence = extractWithKeywords(['urgence', 'contact d\'urgence', 'contact urgence', 'en cas d\'urgence']);
  if (extractedUrgence) {
    fields.emergencyContact = extractedUrgence;
    matchedTags.push(`Urgence : ${fields.emergencyContact}`);
  }

  // 9. Genre
  if (/\b(femme|féminin|madame|mademoiselle|sœur|soeur)\b/i.test(text)) {
    fields.gender = 'F';
    matchedTags.push('Genre : Femme');
  } else if (/\b(homme|masculin|monsieur|frère|frere)\b/i.test(text)) {
    fields.gender = 'M';
    matchedTags.push('Genre : Homme');
  }

  // 10. État civil
  if (/\b(marié|mariée|mariés|foyer)\b/i.test(text)) {
    fields.maritalStatus = 'Marié(e)';
    matchedTags.push('État civil : Marié(e)');
  } else if (/\b(célibataire|celibataire)\b/i.test(text)) {
    fields.maritalStatus = 'Célibataire';
    matchedTags.push('État civil : Célibataire');
  } else if (/\b(veuf|veuve)\b/i.test(text)) {
    fields.maritalStatus = 'Veuf/Veuve';
    matchedTags.push('État civil : Veuf/Veuve');
  }

  // 11. Statut
  if (/\b(nouveau converti|nouveau|nouvelle âme|nouvelle ame)\b/i.test(text)) {
    fields.status = 'nouveau';
    matchedTags.push('Statut : Nouveau Converti');
  } else if (/\b(ancien|responsable|diacre|diaconesse)\b/i.test(text)) {
    fields.status = 'ancien';
    matchedTags.push('Statut : Ancien / Responsable');
  } else if (/\b(visiteur|invité|invite)\b/i.test(text)) {
    fields.status = 'visiteur';
    matchedTags.push('Statut : Visiteur');
  } else if (/\b(membre actif|fidèle actif|fidele actif)\b/i.test(text)) {
    fields.status = 'actif';
    matchedTags.push('Statut : Membre Actif');
  }

  // 12. Baptême
  if (/\b(baptisé d'eau|baptisé par immersion|baptisée|baptise|est baptisé)\b/i.test(text) && !/\b(non baptisé|pas baptisé)\b/i.test(text)) {
    fields.isBaptized = true;
    matchedTags.push('Baptême : Oui');
  } else if (/\b(non baptisé|pas baptisé|non baptisée)\b/i.test(text)) {
    fields.isBaptized = false;
    matchedTags.push('Baptême : Non');
  }

  // 13. Requête de prière
  const extractedPrayer = extractWithKeywords(['prière', 'priere', 'requête', 'requete', 'sujet de prière', 'sujet de priere', 'intercession pour']);
  if (extractedPrayer) {
    fields.prayerRequests = extractedPrayer;
    matchedTags.push(`Prière : ${fields.prayerRequests}`);
  }

  // 14. Notes pastorales
  const extractedNotes = extractWithKeywords(['notes', 'note pastorale', 'remarque', 'suivi pastoral']);
  if (extractedNotes) {
    fields.pastoralNotes = extractedNotes;
    matchedTags.push(`Notes : ${fields.pastoralNotes}`);
  }

  // 15. Église d'origine / Venant d'une autre communauté
  const extractedOriginChurch = extractWithKeywords(['église d\'origine', 'eglise d\'origine', 'communauté d\'origine', 'ancienne église', 'ancienne eglise', 'vient de l\'église', 'vient de']);
  if (extractedOriginChurch) {
    fields.isFromAnotherChurch = true;
    fields.originChurchName = extractedOriginChurch;
    matchedTags.push(`Église d'origine : ${fields.originChurchName}`);
  }

  const extractedOriginCity = extractWithKeywords(['ville d\'origine', 'venant de la ville de']);
  if (extractedOriginCity) {
    fields.isFromAnotherChurch = true;
    fields.originCity = extractedOriginCity;
    matchedTags.push(`Ville d'origine : ${fields.originCity}`);
  }

  const extractedDepartureReason = extractWithKeywords(['motif de départ', 'motif de depart', 'raison du départ', 'cause du départ']);
  if (extractedDepartureReason) {
    fields.isFromAnotherChurch = true;
    fields.departureReason = extractedDepartureReason;
    matchedTags.push(`Motif départ : ${fields.departureReason}`);
  }

  const extractedOriginContact = extractWithKeywords(['contact d\'origine', 'pasteur d\'origine', 'référent d\'origine', 'referent d\'origine']);
  if (extractedOriginContact) {
    fields.isFromAnotherChurch = true;
    fields.originContactPerson = extractedOriginContact;
    matchedTags.push(`Référent : ${fields.originContactPerson}`);
  }

  const extractedStayDuration = extractWithKeywords(['temps de séjour', 'temps de sejour', 'durée de séjour', 'duree de sejour']);
  if (extractedStayDuration) {
    fields.isFromAnotherChurch = true;
    fields.stayDuration = extractedStayDuration;
    matchedTags.push(`Séjour : ${fields.stayDuration}`);
  }

  return { fields, matchedTags };
}

function capitalizeWords(str: string): string {
  return str
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}
