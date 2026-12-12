import { TrainingProgram, ChurchConfig, CourseLesson, TrainingModule } from '../types';

/**
 * Downloads text as a file in the browser
 */
export function downloadTextFile(filename: string, content: string, mimeType: string = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generates a clean, readable text document of a single lesson
 */
export function exportLessonToText(lesson: CourseLesson, moduleName: string, program: TrainingProgram, config: ChurchConfig): string {
  const divider = '='.repeat(70);
  const subDivider = '-'.repeat(70);

  return [
    divider,
    `${config.churchName.toUpperCase()} (${config.acronym})`,
    `Institut Biblique & Formations de Discipulat`,
    divider,
    `Programme : ${program.title} [${program.code}]`,
    `Catégorie : ${program.category} | Niveau : ${program.level}`,
    `Enseignant référant : ${program.instructorName}`,
    `Module    : ${moduleName}`,
    `Leçon     : ${lesson.title}`,
    `Durée     : ${lesson.durationMinutes} minutes`,
    divider,
    '',
    `[ VERSET CLÉ À MÉDITER ]`,
    lesson.keyVerse,
    '',
    `[ TEXTES BIBLIQUES DE RÉFÉRENCE ]`,
    lesson.biblicalReferences.map((ref) => `• ${ref}`).join('\n'),
    '',
    `[ POINTS ESSENTIELS DE L'ENSEIGNEMENT ]`,
    lesson.mainPoints.map((point, i) => `${i + 1}. ${point}`).join('\n\n'),
    '',
    `[ APPLICATION PRATIQUE & VIE QUOTIDIENNE ]`,
    lesson.practicalApplication,
    '',
    `[ FOCUS DE PRIÈRE & PROCLAMATION ]`,
    lesson.prayerFocus,
    '',
    ...(lesson.studyQuestions && lesson.studyQuestions.length > 0
      ? [
          `[ QUESTIONS D'ASSIMILATION & MÉDITATION ]`,
          lesson.studyQuestions.map((q, i) => `Q${i + 1}: ${q}`).join('\n'),
          ''
        ]
      : []),
    subDivider,
    `Document officiel édité par la ${config.churchName}`,
    `Adresse : ${config.address} - Tél : ${config.phone}`,
    `« À Dieu seul soit toute la gloire »`,
    subDivider
  ].join('\n');
}

/**
 * Generates a complete comprehensive syllabus manual for the entire training program
 */
export function exportFullProgramToText(program: TrainingProgram, config: ChurchConfig): string {
  const divider = '='.repeat(76);
  const subDivider = '-'.repeat(76);

  const lines: string[] = [
    divider,
    `           ${config.churchName.toUpperCase()} (${config.acronym})`,
    `               INSTITUT BIBLIQUE & CENTRE DE FORMATION SPIRITUELLE`,
    divider,
    '',
    `   MANUEL COMPLET DE FORMATION & SYLLABUS D'ÉTUDE BIBLIQUE`,
    `   COURS : ${program.title.toUpperCase()}`,
    `   CODE : ${program.code} | NIVEAU : ${program.level}`,
    '',
    divider,
    `INFORMATIONS ACADÉMIQUES :`,
    `• Enseignant / Pasteur référant : ${program.instructorName}`,
    `• Catégorie : ${program.category}`,
    `• Période : du ${program.startDate} au ${program.endDate}`,
    `• Horaires & Lieu : ${program.schedule} • ${program.location}`,
    `• Nombre de modules : ${program.modules.length}`,
    divider,
    '',
    `DESCRIPTION DU CURSUS :`,
    program.description,
    '',
    divider,
    `                     TABLE DES MATIÈRES & MODULES`,
    divider,
    ''
  ];

  program.modules.forEach((mod, mIdx) => {
    lines.push(`MODULE ${mIdx + 1} : ${mod.title.toUpperCase()} (${mod.durationHours}h)`);
    lines.push(`Résumé : ${mod.description}`);
    lines.push('');

    const lessons = mod.lessons || [];
    if (lessons.length === 0) {
      lines.push(`  (Enseignement dispensé en séance plénière)`);
    } else {
      lessons.forEach((les, lIdx) => {
        lines.push(`  Leçon ${mIdx + 1}.${lIdx + 1} : ${les.title} (${les.durationMinutes} min)`);
        lines.push(`  Verset clé : ${les.keyVerse}`);
        lines.push(`  Références bibliques : ${les.biblicalReferences.join(', ')}`);
        lines.push(`  Points d'enseignement :`);
        les.mainPoints.forEach((p, pIdx) => {
          lines.push(`    ${pIdx + 1}) ${p}`);
        });
        lines.push(`  Mise en pratique : ${les.practicalApplication}`);
        lines.push(`  Sujet de prière  : ${les.prayerFocus}`);
        if (les.studyQuestions && les.studyQuestions.length > 0) {
          lines.push(`  Questions d'étude :`);
          les.studyQuestions.forEach((q, qIdx) => {
            lines.push(`    - ${q}`);
          });
        }
        lines.push(`  ${'.'.repeat(60)}`);
      });
    }
    lines.push('');
  });

  lines.push(divider);
  lines.push(`CONDITIONS DE CERTIFICATION & VALIDATION :`);
  lines.push(`• Assiduité minimale requise : 80% des séances.`);
  lines.push(`• Validation de l'ensemble des modules d'évaluation.`);
  lines.push(`• Délivrance de l'attestation officielle signée par le corps pastoral.`);
  lines.push('');
  lines.push(subDivider);
  lines.push(`${config.churchName} - ${config.tagline || ''}`);
  lines.push(`Secrétariat Général : ${config.email} | Contact : ${config.phone}`);
  lines.push(subDivider);

  return lines.join('\n');
}

/**
 * Generates an elegant, printable HTML document for instant download or print
 */
export function generatePrintableHtmlCourse(program: TrainingProgram, config: ChurchConfig): string {
  const modulesHtml = program.modules.map((mod, mIdx) => {
    const lessonsHtml = (mod.lessons || []).map((les, lIdx) => `
      <div class="lesson-card">
        <div class="lesson-header">
          <span class="lesson-number">Leçon ${mIdx + 1}.${lIdx + 1}</span>
          <h4 class="lesson-title">${les.title}</h4>
          <span class="lesson-duration">⏱ ${les.durationMinutes} min</span>
        </div>

        <div class="verse-box">
          <div class="verse-label">Verset Clé à Méditer</div>
          <p class="verse-text">« ${les.keyVerse} »</p>
        </div>

        <div class="scriptures-bar">
          <strong>Références :</strong> ${les.biblicalReferences.map(r => `<span class="ref-tag">📖 ${r}</span>`).join(' ')}
        </div>

        <div class="section-title">Points Principaux du Cours</div>
        <ol class="points-list">
          ${les.mainPoints.map(p => `<li>${p}</li>`).join('')}
        </ol>

        <div class="practical-box">
          <strong>💡 Application Pratique :</strong>
          <p>${les.practicalApplication}</p>
        </div>

        <div class="prayer-box">
          <strong>🔥 Sujet de Prière & Proclamation :</strong>
          <p>${les.prayerFocus}</p>
        </div>

        ${les.studyQuestions && les.studyQuestions.length > 0 ? `
          <div class="questions-box">
            <strong>❓ Questions d'Assimilation :</strong>
            <ul>
              ${les.studyQuestions.map(q => `<li>${q}</li>`).join('')}
            </ul>
          </div>
        ` : ''}
      </div>
    `).join('');

    return `
      <div class="module-section">
        <div class="module-header">
          <span class="module-badge">Module ${mIdx + 1} • ${mod.durationHours} Heures</span>
          <h3 class="module-title">${mod.title}</h3>
          <p class="module-desc">${mod.description}</p>
        </div>
        ${lessonsHtml}
      </div>
    `;
  }).join('');

  return `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>${program.title} - Manuel de Cours ${config.acronym}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,600;1,600&display=swap');
    
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
      color: #0f172a;
      background: #f8fafc;
      padding: 40px 20px;
      line-height: 1.6;
    }
    .container {
      max-width: 850px;
      margin: 0 auto;
      background: #ffffff;
      padding: 50px;
      border-radius: 20px;
      box-shadow: 0 10px 25px rgba(0,0,0,0.05);
      border: 1px solid #e2e8f0;
    }
    .header {
      text-align: center;
      border-bottom: 3px double #d97706;
      padding-bottom: 25px;
      margin-bottom: 30px;
    }
    .church-title {
      font-family: 'Cinzel', serif;
      font-size: 22px;
      color: #0f172a;
      letter-spacing: 1px;
      font-weight: 700;
    }
    .church-subtitle {
      font-size: 13px;
      color: #b45309;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 2px;
      margin-top: 4px;
    }
    .course-banner {
      background: linear-gradient(135deg, #1e293b, #0f172a);
      color: white;
      padding: 25px;
      border-radius: 16px;
      margin-bottom: 35px;
    }
    .course-meta {
      display: inline-block;
      background: #d97706;
      color: #000;
      font-weight: 700;
      font-size: 11px;
      padding: 3px 8px;
      border-radius: 4px;
      margin-bottom: 10px;
    }
    .course-title {
      font-family: 'Playfair Display', serif;
      font-size: 24px;
      color: #fbbf24;
      margin-bottom: 10px;
    }
    .course-desc {
      font-size: 13px;
      color: #cbd5e1;
      margin-bottom: 15px;
    }
    .info-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      background: rgba(255,255,255,0.08);
      padding: 12px;
      border-radius: 8px;
      font-size: 11px;
    }
    .info-label { color: #94a3b8; display: block; }
    .info-value { color: #ffffff; font-weight: 600; }

    .module-section {
      margin-bottom: 40px;
      page-break-inside: avoid;
    }
    .module-header {
      background: #f1f5f9;
      border-left: 5px solid #d97706;
      padding: 15px 20px;
      border-radius: 0 12px 12px 0;
      margin-bottom: 20px;
    }
    .module-badge {
      font-size: 11px;
      font-weight: 700;
      color: #b45309;
      text-transform: uppercase;
    }
    .module-title {
      font-size: 17px;
      font-weight: 700;
      color: #0f172a;
      margin: 4px 0;
    }
    .module-desc {
      font-size: 12px;
      color: #64748b;
    }

    .lesson-card {
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 24px;
      margin-bottom: 20px;
      background: #ffffff;
      page-break-inside: avoid;
    }
    .lesson-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 15px;
      border-bottom: 1px solid #f1f5f9;
      padding-bottom: 10px;
    }
    .lesson-number {
      font-size: 11px;
      font-weight: 700;
      background: #fef3c7;
      color: #92400e;
      padding: 3px 8px;
      border-radius: 6px;
    }
    .lesson-title {
      font-size: 16px;
      font-weight: 700;
      color: #1e293b;
      flex: 1;
      margin-left: 12px;
    }
    .lesson-duration {
      font-size: 12px;
      font-family: monospace;
      color: #64748b;
    }

    .verse-box {
      background: #fffbeb;
      border: 1px solid #fde68a;
      border-left: 4px solid #d97706;
      padding: 12px 16px;
      border-radius: 8px;
      margin-bottom: 15px;
    }
    .verse-label {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      color: #b45309;
      margin-bottom: 4px;
    }
    .verse-text {
      font-family: 'Playfair Display', serif;
      font-style: italic;
      color: #78350f;
      font-size: 14px;
    }

    .scriptures-bar {
      font-size: 12px;
      color: #334155;
      margin-bottom: 15px;
      background: #f8fafc;
      padding: 8px 12px;
      border-radius: 6px;
    }
    .ref-tag {
      background: #e0f2fe;
      color: #0369a1;
      padding: 2px 6px;
      border-radius: 4px;
      font-weight: 600;
      margin-right: 6px;
      display: inline-block;
    }

    .section-title {
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      color: #0f172a;
      letter-spacing: 0.5px;
      margin: 15px 0 8px 0;
    }
    .points-list {
      padding-left: 20px;
      margin-bottom: 15px;
      font-size: 13px;
      color: #334155;
    }
    .points-list li { margin-bottom: 6px; }

    .practical-box {
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      padding: 10px 14px;
      border-radius: 8px;
      font-size: 12px;
      color: #166534;
      margin-bottom: 10px;
    }
    .prayer-box {
      background: #fef2f2;
      border: 1px solid #fecaca;
      padding: 10px 14px;
      border-radius: 8px;
      font-size: 12px;
      color: #991b1b;
      margin-bottom: 10px;
    }
    .questions-box {
      background: #f8fafc;
      border: 1px dashed #cbd5e1;
      padding: 10px 14px;
      border-radius: 8px;
      font-size: 12px;
      color: #475569;
    }
    .questions-box ul { padding-left: 18px; margin-top: 4px; }

    .footer {
      text-align: center;
      border-top: 1px solid #e2e8f0;
      padding-top: 25px;
      margin-top: 40px;
      font-size: 12px;
      color: #64748b;
    }

    @media print {
      body { background: #ffffff; padding: 0; }
      .container { border: none; box-shadow: none; padding: 0; max-width: 100%; }
      .lesson-card { break-inside: avoid; }
      .module-section { break-before: auto; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="church-title">${config.churchName}</div>
      <div class="church-subtitle">Institut Biblique & Centre de Formation Spirituelle</div>
    </div>

    <div class="course-banner">
      <span class="course-meta">${program.code} • ${program.category}</span>
      <h1 class="course-title">${program.title}</h1>
      <p class="course-desc">${program.description}</p>

      <div class="info-grid">
        <div>
          <span class="info-label">Enseignant :</span>
          <span class="info-value">${program.instructorName}</span>
        </div>
        <div>
          <span class="info-label">Niveau :</span>
          <span class="info-value">${program.level}</span>
        </div>
        <div>
          <span class="info-label">Période & Lieu :</span>
          <span class="info-value">${program.schedule} (${program.location})</span>
        </div>
      </div>
    </div>

    ${modulesHtml}

    <div class="footer">
      <p><strong>${config.churchName} (${config.acronym})</strong> — ${config.tagline || ''}</p>
      <p>Adresse : ${config.address} • Contact : ${config.phone}</p>
      <p style="margin-top: 8px; color: #b45309; font-style: italic;">« Vous connaîtrez la vérité, et la vérité vous affranchira. » (Jean 8:32)</p>
    </div>
  </div>
</body>
</html>
  `;
}
