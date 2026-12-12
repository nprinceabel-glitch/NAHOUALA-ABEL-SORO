import pptxgen from 'pptxgenjs';
import { ChurchConfig } from '../types';
import { FileStorageService } from '../services/fileStorageService';
import {
  PresentationSlideData,
  getOfficialPresentationSlides,
  getLiveDocumentationVersion,
} from '../data/appDocumentationRegistry';

export type { PresentationSlideData };
export const OFFICIAL_PRESENTATION_SLIDES: PresentationSlideData[] = getOfficialPresentationSlides();


export const PresentationExporter = {
  /**
   * Generates formatted text version suitable for clipboard copy (WhatsApp, Email, Notes)
   */
  generatePlainText(config?: ChurchConfig): string {
    const churchName = config?.churchName || 'GESTION ÉGLISE PRO (GES-E-PRO)';
    const liveVersion = getLiveDocumentationVersion();
    const slides = getOfficialPresentationSlides();
    const dateStr = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

    let text = `🕊️ PRÉSENTATION OFFICIELLE : ${churchName.toUpperCase()}
Système Pastoral & Ecclésial de Nouvelle Génération — Version v${liveVersion} PRO
Édition : ${dateStr}
Concepteur : Prince Abel • Contact : +225 07 47 15 82 45
==================================================\n\n`;

    slides.forEach((slide) => {
      text += `📍 ${slide.badge.toUpperCase()} : ${slide.title}\n`;
      text += `Sous-titre : ${slide.subtitle}\n`;
      text += `Résumé : ${slide.summary}\n\n`;
      text += `Points Clés :\n`;
      slide.highlights.forEach((h, i) => {
        text += `  ${i + 1}. ${h.title} : ${h.desc}\n`;
      });
      if (slide.quote) {
        text += `\nParole Biblique : ${slide.quote}\n`;
      }
      text += `--------------------------------------------------\n\n`;
    });

    text += `💡 CONDITIONS D'ACCÈS & DÉPLOIEMENT :
• Version Actuelle : GES-E-PRO v${liveVersion} PRO
• Période d'Essai : 3 mois (90 jours) 100% gratuit sans engagement
• Licence Définitive : Paiement unique de 35 € à vie (aucun abonnement mensuel)
• Compatibilité : Téléphones Android, iPhone, Tablettes, PC Windows et Mac
• Support & Assistance Pastorale : Prince Abel (+225 07 47 15 82 45)\n`;

    return text;
  },

  /**
   * Generates a rich Word document (.doc) compatible with MS Word, LibreOffice, WPS, Google Docs
   */
  async exportToWord(config?: ChurchConfig): Promise<void> {
    const churchName = config?.churchName || 'Église Chrétienne';
    const safeChurchName = churchName.replace(/[^a-zA-Z0-9]/g, '_');
    const liveVersion = getLiveDocumentationVersion();
    const slides = getOfficialPresentationSlides();
    const dateStr = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    const fileName = `Presentation_Officielle_GES_E_PRO_v${liveVersion}_${safeChurchName}.doc`;

    let slidesHtml = '';
    slides.forEach((slide, index) => {
      slidesHtml += `
        <div style="page-break-before: ${index === 0 ? 'auto' : 'always'}; margin-bottom: 30px;">
          <div style="background-color: #0f172a; color: #f59e0b; padding: 6px 12px; font-size: 10pt; font-weight: bold; border-radius: 4px; display: inline-block;">
            ${slide.badge.toUpperCase()}
          </div>
          <h2 style="color: #0f172a; font-size: 16pt; margin: 10px 0 4px 0; font-family: Georgia, serif;">
            ${slide.title}
          </h2>
          <p style="color: #b45309; font-size: 11pt; font-weight: bold; margin-top: 0; margin-bottom: 12px;">
            ${slide.subtitle}
          </p>

          <div style="background-color: #f8fafc; border-left: 4px solid #b45309; padding: 10px 14px; margin-bottom: 16px; font-size: 10.5pt; color: #334155; line-height: 1.5;">
            ${slide.summary}
          </div>

          <table style="width: 100%; border-collapse: collapse; margin-top: 10px; margin-bottom: 14px;">
            <tbody>
              <tr>
                <td style="width: 50%; vertical-align: top; padding-right: 8px;">
                  <div style="border: 1px solid #e2e8f0; background-color: #ffffff; padding: 10px; border-radius: 6px; margin-bottom: 8px;">
                    <strong style="color: #0f172a; font-size: 10pt;">✓ ${slide.highlights[0]?.title || ''}</strong>
                    <p style="color: #64748b; font-size: 9.5pt; margin: 4px 0 0 0;">${slide.highlights[0]?.desc || ''}</p>
                  </div>
                  <div style="border: 1px solid #e2e8f0; background-color: #ffffff; padding: 10px; border-radius: 6px;">
                    <strong style="color: #0f172a; font-size: 10pt;">✓ ${slide.highlights[1]?.title || ''}</strong>
                    <p style="color: #64748b; font-size: 9.5pt; margin: 4px 0 0 0;">${slide.highlights[1]?.desc || ''}</p>
                  </div>
                </td>
                <td style="width: 50%; vertical-align: top; padding-left: 8px;">
                  <div style="border: 1px solid #e2e8f0; background-color: #ffffff; padding: 10px; border-radius: 6px; margin-bottom: 8px;">
                    <strong style="color: #0f172a; font-size: 10pt;">✓ ${slide.highlights[2]?.title || ''}</strong>
                    <p style="color: #64748b; font-size: 9.5pt; margin: 4px 0 0 0;">${slide.highlights[2]?.desc || ''}</p>
                  </div>
                  <div style="border: 1px solid #e2e8f0; background-color: #ffffff; padding: 10px; border-radius: 6px;">
                    <strong style="color: #0f172a; font-size: 10pt;">✓ ${slide.highlights[3]?.title || ''}</strong>
                    <p style="color: #64748b; font-size: 9.5pt; margin: 4px 0 0 0;">${slide.highlights[3]?.desc || ''}</p>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          ${slide.quote ? `
            <div style="background-color: #fffbeb; border: 1px dashed #f59e0b; padding: 8px 12px; border-radius: 6px; text-align: center; color: #92400e; font-style: italic; font-size: 9.5pt;">
              ${slide.quote}
            </div>
          ` : ''}
        </div>
      `;
    });

    const wordContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>Présentation GES-E-PRO - ${churchName}</title>
        <style>
          body { font-family: 'Calibri', 'Arial', sans-serif; margin: 30px; color: #0f172a; }
          .cover { text-align: center; border-bottom: 3px double #b45309; padding-bottom: 25px; margin-bottom: 35px; }
          .church-title { font-size: 24pt; font-weight: bold; color: #0f172a; text-transform: uppercase; font-family: Georgia, serif; }
          .app-name { font-size: 16pt; color: #b45309; font-weight: bold; margin-top: 6px; }
          .meta-info { font-size: 10pt; color: #64748b; margin-top: 10px; }
          .footer-box { margin-top: 40px; padding: 16px; background-color: #0f172a; color: #ffffff; text-align: center; border-radius: 8px; font-size: 10pt; }
        </style>
      </head>
      <body>
        <div class="cover">
          <div class="church-title">${churchName.toUpperCase()}</div>
          <div class="app-name">PLAQUETTE OFFICIELLE DE PRÉSENTATION : GES-E-PRO</div>
          <p style="font-size: 11pt; color: #475569; max-width: 600px; margin: 10px auto;">
            Système Intégré de Gestion Pastorale, Démographique, Financière & Spirituelle
          </p>
          <div class="meta-info">
            Version v${liveVersion} PRO • Édité le ${dateStr} • Concepteur : Prince Abel (+225 07 47 15 82 45)
          </div>
        </div>

        ${slidesHtml}

        <div class="footer-box">
          <strong style="color: #f59e0b; font-size: 11pt;">GES-E-PRO v${liveVersion} • L'Outil au Service de la Mission</strong><br/>
          Période d'essai gratuit de 3 mois (90 jours) • Licence perpétuelle à 35 € unique à vie.<br/>
          Contact & Accompagnement : Prince Abel (+225 07 47 15 82 45 / NPRINCEABEL@gmail.com)
        </div>
      </body>
      </html>
    `;

    await FileStorageService.downloadAndArchive({
      fileName,
      content: wordContent,
      mimeType: 'application/msword;charset=utf-8',
      format: 'word',
      recordCount: slides.length,
      description: `Présentation Officielle Word v${liveVersion} (${slides.length} Diapositives)`,
    });
  },

  /**
   * Generates a native PowerPoint (.pptx) presentation file using pptxgenjs
   */
  async exportToPowerPoint(config?: ChurchConfig): Promise<void> {
    const churchName = config?.churchName || 'Église Locale';
    const safeChurchName = churchName.replace(/[^a-zA-Z0-9]/g, '_');
    const liveVersion = getLiveDocumentationVersion();
    const slides = getOfficialPresentationSlides();
    const fileName = `Presentation_Officielle_GES_E_PRO_v${liveVersion}_${safeChurchName}.pptx`;

    const pres = new pptxgen();
    pres.layout = 'LAYOUT_16x9';
    pres.author = 'Prince Abel (+225 07 47 15 82 45)';
    pres.company = churchName;
    pres.title = `Présentation GES-E-PRO - ${churchName}`;
    pres.subject = 'Présentation Complète du Système de Gestion Pastorale & Ecclésiale';

    // SLIDE 1: COVER
    const coverSlide = pres.addSlide();
    coverSlide.background = { color: '0F172A' };

    // Decorative top accent line
    coverSlide.addShape(pres.ShapeType.rect, {
      x: 0,
      y: 0,
      w: '100%',
      h: 0.15,
      fill: { color: 'F59E0B' }
    });

    coverSlide.addText(churchName.toUpperCase(), {
      x: 1.0,
      y: 1.5,
      w: 11.3,
      h: 0.8,
      fontSize: 26,
      fontFace: 'Georgia',
      color: 'F8FAFC',
      bold: true,
      align: 'left'
    });

    coverSlide.addText('GES-E-PRO • GESTION ÉGLISE PRO', {
      x: 1.0,
      y: 2.3,
      w: 11.3,
      h: 0.6,
      fontSize: 20,
      fontFace: 'Calibri',
      color: 'F59E0B',
      bold: true,
      align: 'left'
    });

    coverSlide.addText('Système Pastoral & Ecclésial de Nouvelle Génération (100% Hors-Ligne & Cloud)', {
      x: 1.0,
      y: 2.9,
      w: 11.3,
      h: 0.5,
      fontSize: 14,
      fontFace: 'Calibri',
      color: '94A3B8',
      align: 'left'
    });

    // Overview cards on cover
    coverSlide.addShape(pres.ShapeType.roundRect, {
      x: 1.0,
      y: 3.8,
      w: 3.5,
      h: 2.2,
      fill: { color: '1E293B' },
      line: { color: '334155', width: 1 }
    });
    coverSlide.addText('🕊️ PASTORAL & FIDÈLES\n\n• Recensement complet & CNI\n• Cartes avec QR Code\n• Agenda des visites avec alarme\n• Secret pastoral garanti', {
      x: 1.2,
      y: 4.0,
      w: 3.1,
      h: 1.8,
      fontSize: 11,
      fontFace: 'Calibri',
      color: 'CBD5E1',
      align: 'left'
    });

    coverSlide.addShape(pres.ShapeType.roundRect, {
      x: 4.8,
      y: 3.8,
      w: 3.5,
      h: 2.2,
      fill: { color: '1E293B' },
      line: { color: '334155', width: 1 }
    });
    coverSlide.addText('💰 FINANCES & CROISSANCE\n\n• Reçus officiels signés\n• Nouveau graphique financier\n• Graphique démographique\n• Multi-devises (FCFA, €, $)', {
      x: 5.0,
      y: 4.0,
      w: 3.1,
      h: 1.8,
      fontSize: 11,
      fontFace: 'Calibri',
      color: 'CBD5E1',
      align: 'left'
    });

    coverSlide.addShape(pres.ShapeType.roundRect, {
      x: 8.6,
      y: 3.8,
      w: 3.7,
      h: 2.2,
      fill: { color: '1E293B' },
      line: { color: '334155', width: 1 }
    });
    coverSlide.addText('👥 COLLABORATION ÉGLISE\n\n• Connexion par 1 seul N°/Google\n• Mots de passe par le Pasteur\n• Partage instantané\n• Réception en temps réel', {
      x: 8.8,
      y: 4.0,
      w: 3.3,
      h: 1.8,
      fontSize: 11,
      fontFace: 'Calibri',
      color: 'CBD5E1',
      align: 'left'
    });

    coverSlide.addText(`Version v${liveVersion} PRO • Concepteur : Prince Abel (+225 07 47 15 82 45) • Édition : ${new Date().toLocaleDateString('fr-FR')}`, {
      x: 1.0,
      y: 6.4,
      w: 11.3,
      h: 0.4,
      fontSize: 10,
      fontFace: 'Calibri',
      color: '64748B',
      align: 'center'
    });

    // SLIDES 2 to N: MODULES
    slides.forEach((slideItem, index) => {
      const slide = pres.addSlide();
      slide.background = { color: '0F172A' };

      // Top bar
      slide.addShape(pres.ShapeType.rect, {
        x: 0,
        y: 0,
        w: '100%',
        h: 0.1,
        fill: { color: 'F59E0B' }
      });

      // Badge pill
      slide.addShape(pres.ShapeType.roundRect, {
        x: 0.8,
        y: 0.4,
        w: 3.6,
        h: 0.4,
        fill: { color: '1E293B' },
        line: { color: 'F59E0B', width: 1 }
      });
      slide.addText(slideItem.badge.toUpperCase(), {
        x: 0.8,
        y: 0.4,
        w: 3.6,
        h: 0.4,
        fontSize: 10,
        fontFace: 'Calibri',
        color: 'F59E0B',
        bold: true,
        align: 'center'
      });

      // Pagination indicator
      slide.addText(`${index + 1} / ${slides.length}`, {
        x: 11.0,
        y: 0.4,
        w: 1.5,
        h: 0.4,
        fontSize: 10,
        fontFace: 'Calibri',
        color: '64748B',
        align: 'right'
      });

      // Title & Subtitle
      slide.addText(slideItem.title, {
        x: 0.8,
        y: 0.9,
        w: 11.7,
        h: 0.6,
        fontSize: 20,
        fontFace: 'Georgia',
        color: 'FFFFFF',
        bold: true,
        align: 'left'
      });

      slide.addText(slideItem.subtitle, {
        x: 0.8,
        y: 1.5,
        w: 11.7,
        h: 0.4,
        fontSize: 12,
        fontFace: 'Calibri',
        color: 'CBD5E1',
        align: 'left'
      });

      // Summary Banner
      slide.addShape(pres.ShapeType.roundRect, {
        x: 0.8,
        y: 2.05,
        w: 11.7,
        h: 0.8,
        fill: { color: '1E293B' },
        line: { color: '334155', width: 1 }
      });
      slide.addText(slideItem.summary, {
        x: 1.0,
        y: 2.1,
        w: 11.3,
        h: 0.7,
        fontSize: 10.5,
        fontFace: 'Calibri',
        color: 'E2E8F0',
        align: 'left'
      });

      // 4 Highlights Cards (2x2 Grid)
      const positions = [
        { x: 0.8, y: 3.05, w: 5.7, h: 1.35 },
        { x: 6.8, y: 3.05, w: 5.7, h: 1.35 },
        { x: 0.8, y: 4.55, w: 5.7, h: 1.35 },
        { x: 6.8, y: 4.55, w: 5.7, h: 1.35 },
      ];

      slideItem.highlights.forEach((h, hIdx) => {
        const pos = positions[hIdx];
        if (!pos) return;

        slide.addShape(pres.ShapeType.roundRect, {
          x: pos.x,
          y: pos.y,
          w: pos.w,
          h: pos.h,
          fill: { color: '172033' },
          line: { color: '2A374F', width: 1 }
        });

        slide.addText(`✓ ${h.title}`, {
          x: pos.x + 0.2,
          y: pos.y + 0.15,
          w: pos.w - 0.4,
          h: 0.35,
          fontSize: 11.5,
          fontFace: 'Calibri',
          color: 'F59E0B',
          bold: true
        });

        slide.addText(h.desc, {
          x: pos.x + 0.2,
          y: pos.y + 0.5,
          w: pos.w - 0.4,
          h: 0.75,
          fontSize: 10,
          fontFace: 'Calibri',
          color: '94A3B8'
        });
      });

      // Biblical Scripture Quote at Bottom
      if (slideItem.quote) {
        slide.addShape(pres.ShapeType.roundRect, {
          x: 0.8,
          y: 6.1,
          w: 11.7,
          h: 0.55,
          fill: { color: '271E0B' },
          line: { color: 'B45309', width: 1 }
        });
        slide.addText(slideItem.quote, {
          x: 1.0,
          y: 6.12,
          w: 11.3,
          h: 0.5,
          fontSize: 9.5,
          fontFace: 'Calibri',
          color: 'FDE68A',
          italic: true,
          align: 'center'
        });
      }

      // Speaker Notes
      if (slideItem.speakerNotes) {
        slide.addNotes(slideItem.speakerNotes);
      }
    });

    // Save and download PowerPoint file
    await pres.writeFile({ fileName });

    // Record in local Storage box
    try {
      FileStorageService.archiveImportedFile({
        fileName,
        format: 'pptx',
        description: `Présentation PowerPoint Officielle v${liveVersion} (${slides.length} Diapositives 16:9)`,
        fileSize: 'Fichier PowerPoint (.pptx)',
        recordCount: slides.length,
      });
    } catch {}
  },

  /**
   * Generates a printable PDF / A4 preview using an isolated iframe (popup-safe)
   */
  exportToPdf(config?: ChurchConfig): void {
    const churchName = config?.churchName || 'GES-E-PRO';
    const liveVersion = getLiveDocumentationVersion();
    const slides = getOfficialPresentationSlides();
    const dateStr = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

    let slidesHtml = '';
    slides.forEach((slide, index) => {
      slidesHtml += `
        <div class="slide-page">
          <div class="header-strip">
            <span class="badge">${slide.badge}</span>
            <span class="page-num">Diapositive ${index + 1} / ${slides.length}</span>
          </div>

          <h2 class="slide-title">${slide.title}</h2>
          <p class="slide-subtitle">${slide.subtitle}</p>

          <div class="summary-box">
            ${slide.summary}
          </div>

          <div class="cards-grid">
            ${slide.highlights.map(h => `
              <div class="highlight-card">
                <h3>✓ ${h.title}</h3>
                <p>${h.desc}</p>
              </div>
            `).join('')}
          </div>

          ${slide.quote ? `
            <div class="scripture-box">
              ${slide.quote}
            </div>
          ` : ''}

          <div class="footer-strip">
            <span>${churchName} • Présentation Officielle GES-E-PRO v${liveVersion}</span>
            <span>Édition ${dateStr} • Page ${index + 1}</span>
          </div>
        </div>
      `;
    });

    const printHtml = `
      <!DOCTYPE html>
      <html lang="fr">
      <head>
        <meta charset="utf-8">
        <title>Plaquette Présentation GES-E-PRO - ${churchName}</title>
        <style>
          @page {
            size: A4 landscape;
            margin: 10mm;
          }
          * { box-sizing: border-box; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
            margin: 0;
            padding: 0;
            background: #ffffff;
            color: #0f172a;
          }
          .slide-page {
            page-break-after: always;
            height: 185mm;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding: 12mm;
            border: 1px solid #cbd5e1;
            border-radius: 8mm;
            margin-bottom: 10mm;
            background: #f8fafc;
          }
          .header-strip {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 2px solid #b45309;
            padding-bottom: 6px;
            margin-bottom: 8px;
          }
          .badge {
            background: #0f172a;
            color: #f59e0b;
            font-size: 11px;
            font-weight: bold;
            padding: 3px 10px;
            border-radius: 4px;
            text-transform: uppercase;
          }
          .page-num {
            font-size: 11px;
            color: #64748b;
            font-family: monospace;
          }
          .slide-title {
            font-family: Georgia, serif;
            font-size: 20px;
            color: #0f172a;
            margin: 4px 0 2px 0;
          }
          .slide-subtitle {
            font-size: 12px;
            color: #b45309;
            font-weight: 600;
            margin: 0 0 8px 0;
          }
          .summary-box {
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-left: 4px solid #b45309;
            padding: 8px 12px;
            font-size: 11.5px;
            line-height: 1.4;
            color: #334155;
            border-radius: 4px;
            margin-bottom: 10px;
          }
          .cards-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 8px;
            flex: 1;
            margin-bottom: 8px;
          }
          .highlight-card {
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 6px;
            padding: 8px 10px;
          }
          .highlight-card h3 {
            margin: 0 0 3px 0;
            font-size: 11.5px;
            color: #0f172a;
            font-weight: bold;
          }
          .highlight-card p {
            margin: 0;
            font-size: 10px;
            color: #64748b;
            line-height: 1.35;
          }
          .scripture-box {
            background: #fffbeb;
            border: 1px dashed #f59e0b;
            color: #92400e;
            padding: 6px 10px;
            font-style: italic;
            font-size: 10px;
            text-align: center;
            border-radius: 4px;
            margin-bottom: 6px;
          }
          .footer-strip {
            display: flex;
            justify-content: space-between;
            font-size: 9px;
            color: #94a3b8;
            border-top: 1px solid #e2e8f0;
            padding-top: 4px;
          }
          @media print {
            body { background: transparent; }
            .slide-page {
              border: none;
              border-radius: 0;
              margin: 0;
              height: 100vh;
              page-break-after: always;
            }
          }
        </style>
      </head>
      <body>
        ${slidesHtml}
      </body>
      </html>
    `;

    try {
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.setAttribute('aria-hidden', 'true');
      document.body.appendChild(iframe);

      const frameDoc = iframe.contentDocument || iframe.contentWindow?.document;
      if (frameDoc) {
        frameDoc.open();
        frameDoc.write(printHtml);
        frameDoc.close();
        setTimeout(() => {
          try {
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
          } catch {
            window.print();
          } finally {
            setTimeout(() => {
              iframe.remove();
            }, 1500);
          }
        }, 300);
        return;
      }
    } catch {
      // Fallback below
    }

    const blob = new Blob([printHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Plaquette_Presentation_GES_E_PRO_v${liveVersion}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
};
