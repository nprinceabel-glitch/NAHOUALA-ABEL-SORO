import { Member, ChurchConfig } from '../types';
import { formatDate } from './formatters';
import { classifyMemberAge, ACTIVE_AGE_GROUPS } from './ageGroups';
import { SignatureService } from '../services/signatureService';

/**
 * Generates an offline, self-contained, printable HTML document of the Member Registration Form
 * supporting both pre-filled member data and completely blank forms (formulaire vierge).
 */
export function generateMemberRegistrationDocumentHtml(member: Member | null, config: ChurchConfig): string {
  const safeChurchName = config.churchName || 'Église Évangélique & Missionnaire';
  const safeAcronym = config.acronym || 'GES-E-PRO';
  const isBlank = !member;
  
  const documentTitle = isBlank
    ? `Fiche d'Inscription Vierge - ${safeAcronym} (Format A4)`
    : `Fiche d'Inscription - ${member.lastName.toUpperCase()} ${member.firstName} (${member.matricule})`;

  const todayStr = new Date().toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const secretariatCollab = SignatureService.resolveCollaboratorForRole('secretariat');
  const effectiveSecSigUrl = SignatureService.resolveRoleSignature('secretariat', config);
  const effectiveSecStampUrl = SignatureService.resolveRoleStamp('secretariat', config, {
    collaboratorId: secretariatCollab?.id,
    collaboratorName: secretariatCollab?.name,
  });
  const effectivePastorSigUrl = SignatureService.resolveRoleSignature('pasteur', config, config.leadPastor);
  const effectivePastorStampUrl =
    config.stampUrl ||
    SignatureService.resolveRoleStamp('pasteur', config, {
      collaboratorName: config.leadPastor,
    });

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${documentTitle}</title>
  <style>
    @page { 
      size: A4 portrait; 
      margin: 10mm 12mm; 
    }
    * { 
      box-sizing: border-box; 
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 15px;
      background: #f1f5f9;
      font-size: 11.5px;
      line-height: 1.4;
    }
    .sheet {
      background: #ffffff;
      max-width: 210mm;
      min-height: 297mm;
      margin: 0 auto;
      padding: 24px 28px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      box-shadow: 0 4px 15px rgba(0,0,0,0.08);
      position: relative;
    }
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 12px;
      margin-bottom: 12px;
      gap: 16px;
    }
    .church-brand {
      display: flex;
      align-items: center;
      gap: 12px;
      flex: 1;
    }
    .logo-box {
      width: 65px;
      height: 65px;
      border: 1.5px solid #d97706;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      background: #fff;
      flex-shrink: 0;
    }
    .logo-box img {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
    }
    .church-info h1 {
      margin: 0;
      font-size: 16px;
      font-weight: 800;
      color: #0f172a;
      letter-spacing: -0.3px;
      text-transform: uppercase;
      font-family: Georgia, serif;
    }
    .church-info .acronym {
      color: #b45309;
      font-size: 11px;
      font-weight: 700;
      font-style: italic;
      margin-top: 1px;
    }
    .church-info p {
      margin: 3px 0 0;
      font-size: 10px;
      color: #475569;
    }
    .photo-box {
      width: 85px;
      height: 100px;
      border: 1.5px dashed #94a3b8;
      border-radius: 6px;
      background: #f8fafc;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      flex-shrink: 0;
      padding: 4px;
      overflow: hidden;
    }
    .photo-box img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: 4px;
    }
    .photo-box-label {
      font-size: 8px;
      font-weight: 700;
      color: #64748b;
      text-transform: uppercase;
      line-height: 1.2;
    }
    .title-banner {
      background: #0f172a;
      color: #ffffff;
      padding: 7px 12px;
      border-radius: 5px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
    }
    .title-banner h2 {
      margin: 0;
      font-size: 12px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.8px;
    }
    .title-banner .meta {
      font-size: 9.5px;
      color: #cbd5e1;
      text-align: right;
    }
    .title-banner .meta strong {
      color: #fbbf24;
      font-family: monospace;
      font-size: 11px;
    }
    .section-title {
      font-size: 10.5px;
      font-weight: 800;
      color: #0f172a;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      background: #f1f5f9;
      border-left: 3.5px solid #d97706;
      padding: 3px 8px;
      margin: 10px 0 6px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px 14px;
    }
    .grid-3 {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 6px 14px;
    }
    .field {
      margin-bottom: 2px;
    }
    .field-label {
      font-size: 9px;
      text-transform: uppercase;
      color: #475569;
      font-weight: 700;
      display: block;
      margin-bottom: 2px;
    }
    .field-value {
      font-size: 11px;
      font-weight: 600;
      color: #0f172a;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      padding: 4px 8px;
      border-radius: 4px;
      min-height: 24px;
      display: flex;
      align-items: center;
    }
    .field-value.highlight {
      background: #fffbeb;
      border-color: #fde68a;
      color: #92400e;
    }
    .dotted-line {
      border-bottom: 1px dotted #94a3b8;
      min-height: 22px;
      display: flex;
      align-items: flex-end;
      padding-bottom: 2px;
      font-family: monospace;
      font-size: 10px;
      color: #0f172a;
    }
    .checkbox-group {
      display: flex;
      align-items: center;
      gap: 12px;
      min-height: 22px;
    }
    .checkbox-item {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 10.5px;
      color: #1e293b;
    }
    .box {
      width: 12px;
      height: 12px;
      border: 1.2px solid #475569;
      border-radius: 2px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 9px;
      font-weight: 900;
      line-height: 1;
    }
    .box.checked {
      background: #0f172a;
      color: #fff;
      border-color: #0f172a;
    }
    .notes-box {
      border: 1px solid #e2e8f0;
      background: #fafafa;
      padding: 6px 10px;
      border-radius: 4px;
      font-size: 10.5px;
      color: #334155;
      min-height: 42px;
      line-height: 1.4;
    }
    .dotted-box {
      border: 1px dashed #cbd5e1;
      border-radius: 4px;
      padding: 8px;
      min-height: 42px;
      background: #fff;
    }
    .dotted-row {
      border-bottom: 1px dotted #cbd5e1;
      height: 18px;
    }
    .footer-signatures {
      margin-top: 14px;
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 12px;
      padding-top: 10px;
      border-top: 1px dashed #cbd5e1;
    }
    .sig-block {
      text-align: center;
    }
    .sig-label {
      font-size: 9.5px;
      font-weight: 700;
      text-transform: uppercase;
      color: #334155;
      margin-bottom: 6px;
      display: block;
    }
    .sig-box {
      border: 1px dashed #94a3b8;
      border-radius: 6px;
      height: 75px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      position: relative;
      background: #fafafa;
    }
    .sig-img {
      max-height: 55px;
      max-width: 140px;
      object-fit: contain;
    }
    .stamp-img {
      position: absolute;
      max-height: 65px;
      max-width: 65px;
      opacity: 0.85;
      transform: rotate(-8deg);
    }
    .top-action-bar {
      position: sticky;
      top: 0;
      z-index: 100;
      background: #0f172a;
      color: #ffffff;
      padding: 10px 20px;
      border-radius: 8px;
      max-width: 210mm;
      margin: 0 auto 15px auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    }
    .top-action-bar button {
      background: #d97706;
      color: #0f172a;
      border: none;
      padding: 8px 16px;
      font-size: 13px;
      font-weight: 700;
      border-radius: 6px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      box-shadow: 0 2px 5px rgba(0,0,0,0.2);
    }
    .top-action-bar button:hover {
      background: #b45309;
      color: #ffffff;
    }
    @media print {
      body { 
        background: #ffffff !important; 
        padding: 0 !important; 
      }
      .sheet { 
        border: none !important; 
        box-shadow: none !important; 
        padding: 0 !important; 
        width: 100% !important;
        min-height: auto !important;
      }
      .top-action-bar { 
        display: none !important; 
      }
    }
  </style>
</head>
<body>
  <!-- Action Bar on screen -->
  <div class="top-action-bar">
    <div>
      <strong style="font-size:13px;color:#fbbf24;">📄 Fiche d'Inscription A4 Officielle</strong>
      <span style="font-size:11px;color:#94a3b8;margin-left:8px;">${isBlank ? 'Formulaire Vierge à faire remplir manuellement' : 'Données du fidèle pré-renseignées'}</span>
    </div>
    <div style="display:flex;gap:8px;">
      <button onclick="window.print()">
        🖨️ Imprimer la Fiche (A4 / PDF)
      </button>
    </div>
  </div>

  <div class="sheet">
    <!-- HEADER -->
    <div class="header">
      <div class="church-brand">
        <div class="logo-box">
          ${config.logoUrl 
            ? `<img src="${config.logoUrl}" alt="${safeAcronym}">` 
            : `<span style="font-weight:900;color:#b45309;font-size:26px;">✝</span>`}
        </div>
        <div class="church-info">
          <h1>${safeChurchName}</h1>
          <div class="acronym">« ${config.tagline || 'L\'Esprit du Seigneur est sur moi...'} »</div>
          <p>📍 Siège : ${config.address} • 📞 Tél : ${config.phone} ${config.email ? `• ✉️ Email : ${config.email}` : ''}</p>
        </div>
      </div>
      
      <!-- PHOTO BOX -->
      <div class="photo-box">
        ${!isBlank && member.photoUrl 
          ? `<img src="${member.photoUrl}" alt="${member.firstName} ${member.lastName}">`
          : `<div class="photo-box-label">
              <span style="font-size:18px;display:block;margin-bottom:2px;">📷</span>
              PHOTO D'IDENTITÉ<br><span style="font-size:7px;color:#94a3b8;">(3,5 x 4,5 cm)</span>
            </div>`
        }
      </div>
    </div>

    <!-- TITLE BANNER -->
    <div class="title-banner">
      <div>
        <h2>${isBlank ? "FICHE D'INSCRIPTION & D'ENREGISTREMENT (FORMULAIRE VIERGE)" : "FICHE OFFICIELLE D'IDENTIFICATION & D'ADHÉSION"}</h2>
        <span style="font-size:8.5px;color:#cbd5e1;">Registre du Secrétariat Général & Direction Pastorale</span>
      </div>
      <div class="meta">
        Matricule : <strong>${isBlank ? 'MIDF-__________' : member.matricule}</strong><br>
        <span>Date d'enregistrement : ${isBlank ? todayStr : formatDate(member.joinDate)}</span>
      </div>
    </div>

    <!-- 1. ÉTAT CIVIL & IDENTITÉ -->
    <div class="section-title">
      <span>1. État Civil & Identité</span>
      <span style="font-size:8px;font-weight:normal;color:#64748b;">(Écrire lisiblement en lettres capitales)</span>
    </div>

    <div class="grid-2">
      <div class="field">
        <span class="field-label">Nom de famille :</span>
        ${isBlank 
          ? `<div class="dotted-line">...................................................................................................</div>`
          : `<div class="field-value highlight">${member.lastName.toUpperCase()}</div>`
        }
      </div>
      <div class="field">
        <span class="field-label">Prénom(s) :</span>
        ${isBlank 
          ? `<div class="dotted-line">...................................................................................................</div>`
          : `<div class="field-value">${member.firstName}</div>`
        }
      </div>
    </div>

    <div class="grid-3" style="margin-top:6px;">
      <div class="field">
        <span class="field-label">Sexe / Genre :</span>
        <div class="checkbox-group">
          <span class="checkbox-item">
            <span class="box ${!isBlank && member.gender === 'M' ? 'checked' : ''}">${!isBlank && member.gender === 'M' ? '✓' : ''}</span>
            Masculin (Frère)
          </span>
          <span class="checkbox-item">
            <span class="box ${!isBlank && member.gender === 'F' ? 'checked' : ''}">${!isBlank && member.gender === 'F' ? '✓' : ''}</span>
            Féminin (Sœur)
          </span>
        </div>
      </div>
      <div class="field">
        <span class="field-label">Date & Lieu de Naissance :</span>
        ${isBlank 
          ? `<div class="dotted-line">..... / ..... / 19...... à ....................................</div>`
          : `<div class="field-value">${member.birthDate ? formatDate(member.birthDate) : 'Non renseignée'}</div>`
        }
      </div>
      <div class="field">
        <span class="field-label">Profession / Métier :</span>
        ${isBlank 
          ? `<div class="dotted-line">.............................................................</div>`
          : `<div class="field-value">${member.profession || 'Non renseignée'}</div>`
        }
      </div>
    </div>

    <div class="grid-2" style="margin-top:6px;">
      <div class="field">
        <span class="field-label">Situation Matrimoniale :</span>
        <div class="checkbox-group">
          ${(['Célibataire', 'Marié(e)', 'Veuf(ve)', 'Divorcé(e)'] as const).map(sit => `
            <span class="checkbox-item">
              <span class="box ${!isBlank && member.maritalStatus === sit ? 'checked' : ''}">${!isBlank && member.maritalStatus === sit ? '✓' : ''}</span>
              ${sit}
            </span>
          `).join('')}
        </div>
      </div>
      <div class="field">
        <span class="field-label">Nombre d'enfants à charge :</span>
        <div class="dotted-line">${!isBlank ? 'N/A' : '.............................................................'}</div>
      </div>
    </div>

    <div style="margin-top:6px;" class="field">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:3px;">
        <span class="field-label" style="margin-bottom:0;">Tranche d'Âge / Mention Catégorie :</span>
        ${!isBlank ? `<span style="font-size:10px;font-weight:800;color:#92400e;background:#fffbeb;border:1px solid #fde68a;padding:1px 7px;border-radius:4px;text-transform:uppercase;">Mention : ${classifyMemberAge(member).mentionText}</span>` : ''}
      </div>
      <div class="checkbox-group" style="flex-wrap:wrap;gap:10px;">
        ${ACTIVE_AGE_GROUPS.map((grp) => {
          const isChecked = !isBlank && classifyMemberAge(member).groupId === grp.id;
          return `
            <span class="checkbox-item" style="${isChecked ? 'font-weight:800;color:#0f172a;' : ''}">
              <span class="box ${isChecked ? 'checked' : ''}">${isChecked ? '✓' : ''}</span>
              ${grp.label} <span style="font-size:9px;color:#64748b;">(${grp.rangeLabel})</span>
            </span>
          `;
        }).join('')}
      </div>
    </div>

    <!-- 2. COORDONNÉES & RÉSIDENCE -->
    <div class="section-title">
      <span>2. Coordonnées & Résidence</span>
    </div>

    <div class="grid-2">
      <div class="field">
        <span class="field-label">Numéro de Téléphone Principal :</span>
        ${isBlank 
          ? `<div class="dotted-line">...................................................................................................</div>`
          : `<div class="field-value highlight">${member.phone || 'Non renseigné'}</div>`
        }
      </div>
      <div class="field">
        <span class="field-label">Adresse Email :</span>
        ${isBlank 
          ? `<div class="dotted-line">...................................................................................................</div>`
          : `<div class="field-value">${member.email || 'Non renseignée'}</div>`
        }
      </div>
    </div>

    <div class="grid-3" style="margin-top:6px;">
      <div class="field">
        <span class="field-label">Ville / Commune :</span>
        ${isBlank 
          ? `<div class="dotted-line">.............................................................</div>`
          : `<div class="field-value">${member.city}</div>`
        }
      </div>
      <div class="field">
        <span class="field-label">Quartier / Repère de domicile :</span>
        ${isBlank 
          ? `<div class="dotted-line">.............................................................</div>`
          : `<div class="field-value">${member.address || 'Non précisé'}</div>`
        }
      </div>
      <div class="field">
        <span class="field-label">Contact d'Urgence (Parent / Proche) :</span>
        ${isBlank 
          ? `<div class="dotted-line">.............................................................</div>`
          : `<div class="field-value">${member.emergencyContact || 'Non renseigné'}</div>`
        }
      </div>
    </div>

    <!-- 3. VIE SPIRITUELLE & ENGAGEMENT -->
    <div class="section-title">
      <span>3. Vie Spirituelle & Engagement dans l'Assemblée</span>
    </div>

    <div class="grid-3">
      <div class="field">
        <span class="field-label">Statut au sein de l'Église :</span>
        ${isBlank 
          ? `<div class="checkbox-group" style="flex-wrap:wrap;gap:8px;">
              <span class="checkbox-item"><span class="box"></span> Nouveau Converti</span>
              <span class="checkbox-item"><span class="box"></span> Membre / Fidèle</span>
              <span class="checkbox-item"><span class="box"></span> Serviteur / Ouvrier</span>
            </div>`
          : `<div class="field-value highlight">${member.status.toUpperCase()}</div>`
        }
      </div>
      <div class="field">
        <span class="field-label">Département ou Pôle ministériel :</span>
        ${isBlank 
          ? `<div class="dotted-line">.............................................................</div>`
          : `<div class="field-value">${member.department}</div>`
        }
      </div>
      <div class="field">
        <span class="field-label">Cellule de Maison / Groupe de Prière :</span>
        ${isBlank 
          ? `<div class="dotted-line">.............................................................</div>`
          : `<div class="field-value">${member.cellGroup}</div>`
        }
      </div>
    </div>

    <div class="grid-2" style="margin-top:6px;">
      <div class="field">
        <span class="field-label">Baptême d'eau par immersion :</span>
        <div class="checkbox-group">
          <span class="checkbox-item">
            <span class="box ${!isBlank && member.isBaptized ? 'checked' : ''}">${!isBlank && member.isBaptized ? '✓' : ''}</span>
            OUI, Baptisé(e)
          </span>
          <span class="checkbox-item">
            <span class="box ${!isBlank && !member.isBaptized ? 'checked' : ''}">${!isBlank && !member.isBaptized ? '✓' : ''}</span>
            NON (En préparation / À planifier)
          </span>
        </div>
      </div>
      <div class="field">
        <span class="field-label">Date & Lieu du baptême :</span>
        ${isBlank 
          ? `<div class="dotted-line">..... / ..... / 20...... à .................................... (Pasteur : ............................)</div>`
          : `<div class="field-value">${member.baptismDate ? `${formatDate(member.baptismDate)} à ${member.baptismLocation || safeAcronym}${member.baptismOfficiant ? ` (Pasteur : ${member.baptismOfficiant})` : ''}` : 'N/A'}</div>`
        }
      </div>
    </div>

    <div class="grid-2" style="margin-top:6px;">
      <div class="field">
        <span class="field-label">Ancienne Assemblée / Église de provenance :</span>
        ${isBlank 
          ? `<div class="dotted-line">...................................................................................................</div>`
          : `<div class="field-value">${member.originChurchName || 'Aucune / Première adhésion'}</div>`
        }
      </div>
      <div class="field">
        <span class="field-label">Motif d'adhésion / de transfert :</span>
        ${isBlank 
          ? `<div class="dotted-line">...................................................................................................</div>`
          : `<div class="field-value">${member.departureReason || 'Conviction personnelle / Déménagement'}</div>`
        }
      </div>
    </div>

    <!-- 4. REQUÊTES DE PRIÈRE -->
    <div class="section-title" style="margin-top:8px;">
      <span>4. Sujet de Prière & Requête d'Intercession Personnelle</span>
    </div>
    ${!isBlank && member.prayerRequests 
      ? `<div class="notes-box">« ${member.prayerRequests} »</div>`
      : `<div class="dotted-box">
          <div class="dotted-row"></div>
          <div class="dotted-row"></div>
        </div>`
    }

    <!-- 5. OBSERVATIONS PASTORALES -->
    <div class="section-title" style="margin-top:8px;">
      <span>5. Visa & Observations du Pasteur / Responsable</span>
    </div>
    ${!isBlank && member.pastoralNotes 
      ? `<div class="notes-box">${member.pastoralNotes}</div>`
      : `<div class="dotted-box">
          <div class="dotted-row"></div>
          <div class="dotted-row"></div>
        </div>`
    }

    <!-- 6. SIGNATURES & CACHETS OFFICIELS SÉPARÉS -->
    <div class="footer-signatures">
      <div class="sig-block">
        <span class="sig-label">1. Signature du Fidèle</span>
        <div class="sig-box">
          ${!isBlank && member?.signatureUrl
            ? `<img src="${member.signatureUrl}" class="sig-img" alt="Signature du Fidèle">`
            : `<span style="font-size:9.5px;color:#94a3b8;">Signature & Date</span>`
          }
        </div>
        <div style="font-size:8.5px;color:#64748b;margin-top:3px;">Mention « Lu et approuvé »</div>
      </div>

      <div class="sig-block">
        <span class="sig-label">2. Visa du Secrétariat Général</span>
        <div class="sig-box">
          ${effectiveSecSigUrl ? `<img src="${effectiveSecSigUrl}" class="sig-img" alt="Signature Secrétariat">` : `<span style="font-size:9px;color:#94a3b8;">Visa administratif</span>`}
          ${effectiveSecStampUrl ? `<img src="${effectiveSecStampUrl}" class="stamp-img" alt="Tampon Secrétariat">` : ''}
        </div>
        <div style="font-size:8.5px;color:#334155;font-weight:700;margin-top:3px;">
          ${secretariatCollab?.name || 'Secrétariat Général'}
        </div>
      </div>

      <div class="sig-block">
        <span class="sig-label">3. Approbation Pastorale</span>
        <div class="sig-box" style="border-color:#d97706;background:#fffbeb;">
          ${effectivePastorSigUrl ? `<img src="${effectivePastorSigUrl}" class="sig-img" alt="Signature Pasteur">` : `<span style="font-size:9px;color:#94a3b8;">Signature Pastorale</span>`}
          ${effectivePastorStampUrl ? `<img src="${effectivePastorStampUrl}" class="stamp-img" alt="Sceau Direction Pastorale">` : ''}
        </div>
        <div style="font-size:8.5px;color:#78350f;font-weight:700;margin-top:3px;">
          ${config.signatoryTitle || `${config.leadPastor} - Pasteur Principal`}
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Direct file download as offline HTML document.
 */
export function downloadMemberRegistrationDocument(member: Member | null, config: ChurchConfig): void {
  const htmlContent = generateMemberRegistrationDocumentHtml(member, config);
  const safeAcronym = config.acronym || 'GES-E-PRO';
  
  let fileName = `fiche_inscription_vierge_${safeAcronym}_A4.html`;
  if (member) {
    const cleanName = `${member.lastName}_${member.firstName}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    fileName = `fiche_officielle_${cleanName}_${member.matricule}.html`;
  }

  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Triggers clean print dialog using a hidden iframe to bypass modal and iframe clipping.
 * Automatically falls back to direct download if print() is blocked by the browser.
 */
export function printMemberRegistrationDocument(member: Member | null, config: ChurchConfig): boolean {
  const htmlContent = generateMemberRegistrationDocumentHtml(member, config);
  
  try {
    // Remove previous print iframe if exists
    const existing = document.getElementById('temp-member-print-iframe');
    if (existing && document.body.contains(existing)) {
      document.body.removeChild(existing);
    }

    const iframe = document.createElement('iframe');
    iframe.id = 'temp-member-print-iframe';
    // Use proper dimensions offscreen so Chromium/Safari engine renders layout
    iframe.setAttribute(
      'style',
      'position:fixed;left:-9999px;top:0;width:210mm;height:297mm;border:none;opacity:0;pointer-events:none;z-index:-9999;'
    );
    
    document.body.appendChild(iframe);
    
    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(htmlContent);
      doc.close();

      setTimeout(() => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch (printErr) {
          console.warn('Iframe print failed or blocked, falling back to window.print', printErr);
          window.print();
        } finally {
          setTimeout(() => {
            try {
              if (document.body.contains(iframe)) {
                document.body.removeChild(iframe);
              }
            } catch {}
          }, 3000);
        }
      }, 350);

      return true;
    }
  } catch (err) {
    console.warn('Printing iframe error, falling back to window.print', err);
    window.print();
  }

  return false;
}

/**
 * Opens the document in a new browser tab for 100% unrestricted native printing (Ctrl+P)
 */
export function openMemberRegistrationInNewTab(member: Member | null, config: ChurchConfig): void {
  const htmlContent = generateMemberRegistrationDocumentHtml(member, config);
  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank');
  if (!win) {
    // If popup was blocked by browser, fallback to download
    downloadMemberRegistrationDocument(member, config);
  }
}
