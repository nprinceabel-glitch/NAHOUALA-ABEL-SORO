import React, { useState } from 'react';
import { Member, TrainingProgram, ChurchConfig, StudentEnrollment } from '../types';
import { formatDate } from '../lib/formatters';
import { 
  X, 
  Printer, 
  Award, 
  Cross, 
  ShieldCheck, 
  Edit3, 
  Sparkles, 
  Palette, 
  Check, 
  RotateCcw,
  BookOpen,
  PenTool
} from 'lucide-react';
import { SignatureQuickModal } from './SignatureQuickModal';
import { SignatureService } from '../services/signatureService';

interface CertificateModalProps {
  member: Member;
  program: TrainingProgram;
  enrollment: StudentEnrollment;
  config: ChurchConfig;
  onClose: () => void;
}

type CertificateTheme = 'gold' | 'royal_blue' | 'crimson' | 'emerald';

const THEME_STYLES: Record<CertificateTheme, {
  name: string;
  borderClass: string;
  titleColor: string;
  badgeBg: string;
  accentColor: string;
  radialGradient: string;
}> = {
  gold: {
    name: 'Or Impérial',
    borderClass: 'border-amber-600/80',
    titleColor: 'text-amber-800',
    badgeBg: 'bg-amber-500/20 text-amber-900 border-amber-300',
    accentColor: 'border-amber-600',
    radialGradient: 'radial-gradient(circle at center, rgba(254, 243, 199, 0.35) 0%, transparent 70%)',
  },
  royal_blue: {
    name: 'Bleu Sacerdotal',
    borderClass: 'border-blue-700/80',
    titleColor: 'text-blue-900',
    badgeBg: 'bg-blue-500/20 text-blue-950 border-blue-300',
    accentColor: 'border-blue-700',
    radialGradient: 'radial-gradient(circle at center, rgba(219, 234, 254, 0.4) 0%, transparent 70%)',
  },
  crimson: {
    name: 'Bordeaux Pourpre',
    borderClass: 'border-rose-800/80',
    titleColor: 'text-rose-900',
    badgeBg: 'bg-rose-500/20 text-rose-950 border-rose-300',
    accentColor: 'border-rose-800',
    radialGradient: 'radial-gradient(circle at center, rgba(255, 228, 230, 0.4) 0%, transparent 70%)',
  },
  emerald: {
    name: 'Vert Émeraude',
    borderClass: 'border-emerald-700/80',
    titleColor: 'text-emerald-900',
    badgeBg: 'bg-emerald-500/20 text-emerald-950 border-emerald-300',
    accentColor: 'border-emerald-700',
    radialGradient: 'radial-gradient(circle at center, rgba(209, 250, 229, 0.4) 0%, transparent 70%)',
  },
};

const DOCUMENT_TITLES = [
  'CERTIFICAT DE RÉUSSITE',
  'DIPLÔME DE FORMATION BIBLIQUE',
  'ATTESTATION DE FIN D\'ÉTUDES',
  'DIPLÔME DE MINISTÈRE & DISCIPULAT',
  'CERTIFICAT DE CAPACITÉ MINISTÉRIELLE',
  'CERTIFICAT DE MÉRITE ET D\'EXCELLENCE',
];

const BIBLE_VERSES = [
  {
    ref: '2 Timothée 2:15',
    text: 'Efforce-toi de te présenter devant Dieu comme un homme éprouvé, un ouvrier qui n\'a point à rougir, qui dispense droitement la parole de la vérité.',
  },
  {
    ref: 'Josué 1:8',
    text: 'Que ce livre de la loi ne s\'éloigne point de ta bouche; médite-le jour et nuit, pour agir fidèlement selon tout ce qui y est écrit; car c\'est alors que tu auras du succès dans tes entreprises.',
  },
  {
    ref: 'Colossiens 3:23',
    text: 'Tout ce que vous faites, faites-le de bon cœur, comme pour le Seigneur et non pour des hommes.',
  },
  {
    ref: 'Matthieu 28:19-20',
    text: 'Allez, faites de toutes les nations des disciples, les baptisant au nom du Père, du Fils et du Saint-Esprit, et enseignez-leur à observer tout ce que je vous ai prescrit.',
  },
];

export const CertificateModal: React.FC<CertificateModalProps> = ({
  member,
  program,
  enrollment,
  config,
  onClose,
}) => {
  // Customization state
  const [isCustomizing, setIsCustomizing] = useState(false);
  const [theme, setTheme] = useState<CertificateTheme>('gold');
  const [docBannerTitle, setDocBannerTitle] = useState('Attestation de Fin de Formation');
  const [mainTitle, setMainTitle] = useState('CERTIFICAT DE RÉUSSITE');
  const [recipientName, setRecipientName] = useState(`${member.firstName} ${member.lastName}`);
  const [courseTitle, setCourseTitle] = useState(program.title);
  const [mention, setMention] = useState(enrollment.grade || 'Très Bien (Félicitations du Jury)');
  const [selectedVerseIndex, setSelectedVerseIndex] = useState(0);
  const [customVerseText, setCustomVerseText] = useState(BIBLE_VERSES[0].text);
  const [customVerseRef, setCustomVerseRef] = useState(BIBLE_VERSES[0].ref);
  const [signatory1Title, setSignatory1Title] = useState('L\'Enseignant / Formateur Référant');
  const [signatory1Name, setSignatory1Name] = useState(program.instructorName);
  const [signatory2Title, setSignatory2Title] = useState(config.signatoryTitle || 'Le Pasteur Principal');
  const [signatory2Name, setSignatory2Name] = useState(config.leadPastor.split('&')[0].trim());
  const [issueDate, setIssueDate] = useState(enrollment.certificationDate || new Date().toISOString().split('T')[0]);
  const [showPhoto, setShowPhoto] = useState(Boolean(member.photoUrl));
  const [showOfficialStamp, setShowOfficialStamp] = useState(true);
  const [signatory1SignatureUrl, setSignatory1SignatureUrl] = useState<string | undefined>(() =>
    SignatureService.getDocumentSlotSignature('certificate-signatory-1')
  );
  const [signatory2SignatureUrl, setSignatory2SignatureUrl] = useState<string | undefined>(() =>
    SignatureService.resolveRoleSignature('pasteur', config, config.leadPastor, 'certificate-signatory-2')
  );
  const [activeSigSlot, setActiveSigSlot] = useState<'sig1' | 'sig2' | null>(null);
  const effectiveChurchStampUrl = SignatureService.resolveRoleStamp('pasteur', config, {
    collaboratorName: signatory2Name,
  });

  const handlePrint = () => {
    window.print();
  };

  const currentTheme = THEME_STYLES[theme];

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 my-auto"
      >
        
        {/* Controls - Hidden on print */}
        <div className="bg-slate-900 px-4 sm:px-5 py-3 text-white flex items-center justify-between no-print border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-400" />
            <span className="text-xs sm:text-sm font-bold tracking-wide">
              Concepteur & Éditeur de Diplômes et Certificats
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsCustomizing(!isCustomizing)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                isCustomizing
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700 border-slate-700'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{isCustomizing ? 'Masquer' : 'Personnaliser'}</span>
            </button>

            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimer</span>
            </button>

            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto min-h-0 flex-1">
          {/* Customization Drawer / Panel */}
          {isCustomizing && (
          <div className="no-print bg-slate-50 border-b border-slate-200 p-4 animate-in slide-in-from-top-4 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5 text-xs">
                <Palette className="w-4 h-4 text-amber-600" />
                Options de Personnalisation en Direct
              </span>
              <span className="text-[11px] text-slate-500">
                Toutes les modifications s'appliquent immédiatement sur le modèle ci-dessous.
              </span>
            </div>

            {/* Theme & Template Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Thème Visuel & Couleur</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(Object.keys(THEME_STYLES) as CertificateTheme[]).map((tKey) => (
                    <button
                      key={tKey}
                      type="button"
                      onClick={() => setTheme(tKey)}
                      className={`p-1.5 rounded-lg border text-[11px] font-bold text-center transition-all flex items-center justify-center gap-1 ${
                        theme === tKey
                          ? 'border-amber-500 bg-amber-50 text-slate-900 shadow-2xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {theme === tKey && <Check className="w-3 h-3 text-amber-600" />}
                      <span>{THEME_STYLES[tKey].name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Titre Officiel du Diplôme</label>
                <select
                  value={mainTitle}
                  onChange={(e) => setMainTitle(e.target.value)}
                  className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs"
                >
                  {DOCUMENT_TITLES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">En-tête de la Bannière</label>
                <input
                  type="text"
                  value={docBannerTitle}
                  onChange={(e) => setDocBannerTitle(e.target.value)}
                  className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs"
                  placeholder="Ex: Attestation de Fin de Formation"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mention Attribuée</label>
                <input
                  type="text"
                  value={mention}
                  onChange={(e) => setMention(e.target.value)}
                  className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-emerald-800"
                  placeholder="Ex: Très Bien (Félicitations du Jury)"
                />
              </div>
            </div>

            {/* Names & Titles */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nom du Récipiendaire</label>
                <input
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Intitulé de la Formation</label>
                <input
                  type="text"
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                  className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Date de Délivrance</label>
                <input
                  type="date"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs"
                />
              </div>
            </div>

            {/* Verset biblique & Signatures */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Verset Biblique d'Ancrage</label>
                <select
                  value={selectedVerseIndex}
                  onChange={(e) => {
                    const idx = parseInt(e.target.value);
                    setSelectedVerseIndex(idx);
                    setCustomVerseText(BIBLE_VERSES[idx].text);
                    setCustomVerseRef(BIBLE_VERSES[idx].ref);
                  }}
                  className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs"
                >
                  {BIBLE_VERSES.map((v, i) => (
                    <option key={i} value={i}>{v.ref}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Signataire 1 (Titre & Nom)</label>
                <div className="space-y-1">
                  <input
                    type="text"
                    value={signatory1Title}
                    onChange={(e) => setSignatory1Title(e.target.value)}
                    className="w-full p-1.5 bg-white border border-slate-300 rounded text-[11px]"
                    placeholder="Titre signataire 1"
                  />
                  <input
                    type="text"
                    value={signatory1Name}
                    onChange={(e) => setSignatory1Name(e.target.value)}
                    className="w-full p-1.5 bg-white border border-slate-300 rounded text-[11px] font-bold"
                    placeholder="Nom signataire 1"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Signataire 2 (Titre & Nom)</label>
                <div className="space-y-1">
                  <input
                    type="text"
                    value={signatory2Title}
                    onChange={(e) => setSignatory2Title(e.target.value)}
                    className="w-full p-1.5 bg-white border border-slate-300 rounded text-[11px]"
                    placeholder="Titre signataire 2"
                  />
                  <input
                    type="text"
                    value={signatory2Name}
                    onChange={(e) => setSignatory2Name(e.target.value)}
                    className="w-full p-1.5 bg-white border border-slate-300 rounded text-[11px] font-bold"
                    placeholder="Nom signataire 2"
                  />
                </div>
              </div>
            </div>

            {/* Checkboxes */}
            <div className="flex items-center gap-6 pt-1">
              <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={showPhoto}
                  onChange={(e) => setShowPhoto(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-600"
                />
                <span>Afficher la Photo du Membre</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={showOfficialStamp}
                  onChange={(e) => setShowOfficialStamp(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-600"
                />
                <span>Afficher le Tampon / Sceau Officiel</span>
              </label>
            </div>
          </div>
        )}

        {/* Certificate Paper */}
        <div className="p-4 sm:p-8 bg-slate-100 dark:bg-slate-950 print:bg-white print:p-0 overflow-x-auto">
          <div 
            id="midf-printable-certificate"
            className={`w-full bg-white keep-white text-slate-900 p-6 sm:p-10 rounded-2xl border-4 ${currentTheme.borderClass} shadow-xl print:shadow-none relative text-center space-y-6 transition-all duration-300`}
            style={{
              backgroundImage: currentTheme.radialGradient,
            }}
          >
            {/* Corner Decorative Accents */}
            <div className={`absolute top-2 left-2 w-6 h-6 border-t-2 border-l-2 ${currentTheme.accentColor}`}></div>
            <div className={`absolute top-2 right-2 w-6 h-6 border-t-2 border-r-2 ${currentTheme.accentColor}`}></div>
            <div className={`absolute bottom-2 left-2 w-6 h-6 border-b-2 border-l-2 ${currentTheme.accentColor}`}></div>
            <div className={`absolute bottom-2 right-2 w-6 h-6 border-b-2 border-r-2 ${currentTheme.accentColor}`}></div>

            {/* Church Emblem & Title */}
            <div className="space-y-1">
              <div className={`mx-auto w-16 h-16 rounded-2xl bg-white border-2 ${currentTheme.borderClass} p-1 flex items-center justify-center shadow-md overflow-hidden`}>
                {config.logoUrl ? (
                  <img
                    src={config.logoUrl}
                    alt={config.churchName}
                    className="w-full h-full object-contain"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-full h-full rounded-xl bg-amber-600 text-white flex items-center justify-center">
                    <Cross className="w-8 h-8 stroke-[2.5]" />
                  </div>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-black font-serif uppercase tracking-widest text-slate-900 mt-2">
                {config.churchName}
              </h2>
              <p className="text-xs font-bold uppercase tracking-wider font-mono text-slate-700">
                {config.acronym} • INSTITUT BIBLIQUE & PÔLE FORMATION
              </p>
              <p className="text-[11px] text-slate-500 italic font-serif">
                « Libérés pour servir, formés pour régner »
              </p>
            </div>

            {/* Diploma Banner */}
            <div className="py-2 border-y border-slate-300/80">
              <span className="text-xs font-serif uppercase tracking-widest text-slate-500 font-semibold">
                {docBannerTitle}
              </span>
              <h3 className={`text-2xl sm:text-3xl font-serif font-black ${currentTheme.titleColor} tracking-tight mt-1`}>
                {mainTitle}
              </h3>
            </div>

            {/* Main statement */}
            <div className="space-y-3 py-2">
              <p className="text-xs text-slate-600 italic">
                Ce présent diplôme est décerné avec honneur, félicitations et bénédiction pastorale à :
              </p>

              <div className="flex items-center justify-center gap-3">
                {showPhoto && member.photoUrl && (
                  <img
                    src={member.photoUrl}
                    alt={recipientName}
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover border-2 border-amber-400 shadow-sm shrink-0"
                  />
                )}
                <div className="text-2xl sm:text-3xl font-bold font-serif text-slate-950 border-b-2 border-amber-500 pb-1 inline-block px-4">
                  {recipientName}
                </div>
              </div>

              <div className="text-[11px] font-mono text-slate-500">
                Matricule académique : <strong>{member.matricule}</strong>
              </div>

              <p className="text-xs text-slate-600 max-w-lg mx-auto leading-relaxed pt-1">
                Pour avoir satisfait avec assiduité, rigueur biblique et excellence à l'ensemble des modules d'enseignement et examens du cursus :
              </p>

              <div className="bg-white/80 p-3.5 rounded-xl border border-slate-200 inline-block max-w-md shadow-2xs">
                <div className="font-serif font-bold text-base text-slate-900">
                  {courseTitle}
                </div>
                <div className="text-[11px] text-slate-600 mt-0.5">
                  Code : {program.code} • {program.level}
                </div>
              </div>

              {mention && (
                <div className="pt-1">
                  <span className={`inline-block px-4 py-1 rounded-full text-xs font-black tracking-wide border shadow-2xs ${currentTheme.badgeBg}`}>
                    MENTION : {mention}
                  </span>
                </div>
              )}
            </div>

            {/* Scripture quote */}
            <div className="text-[11.5px] text-slate-600 italic font-serif max-w-lg mx-auto leading-relaxed border-t border-slate-200 pt-3">
              « {customVerseText} »
              <span className="block not-italic font-bold text-[10.5px] text-amber-800 mt-0.5 font-mono">
                — {customVerseRef}
              </span>
            </div>

            {/* Signatures & Stamp */}
            <div className="pt-6 border-t border-slate-200 grid grid-cols-2 gap-8 text-xs text-slate-700">
              <div className="text-center space-y-2">
                <span className="text-[11px] text-slate-500 block font-medium">{signatory1Title}</span>
                <button
                  type="button"
                  onClick={() => setActiveSigSlot('sig1')}
                  title="Cliquer pour signer ou choisir une signature conservée"
                  className="h-14 w-full flex flex-col items-center justify-center cursor-pointer group relative"
                >
                  {signatory1SignatureUrl ? (
                    <img
                      src={signatory1SignatureUrl}
                      alt={signatory1Name}
                      className="max-h-12 max-w-[150px] object-contain"
                    />
                  ) : (
                    <span className="font-serif italic font-bold text-slate-800 text-sm flex items-center gap-1.5">
                      <span>{signatory1Name}</span>
                      <PenTool className="w-3 h-3 text-blue-600 no-print opacity-70 group-hover:opacity-100" />
                    </span>
                  )}
                </button>
                <div className="w-36 h-0.5 bg-slate-300 mx-auto"></div>
                <span className="text-[10px] font-semibold text-slate-600 block">{signatory1Name}</span>
              </div>

              <div className="text-center space-y-2">
                <span className="text-[11px] text-slate-500 block font-medium">{signatory2Title}</span>
                <button
                  type="button"
                  onClick={() => setActiveSigSlot('sig2')}
                  title="Cliquer pour signer ou choisir une signature conservée"
                  className="h-14 w-full flex items-center justify-center gap-2 cursor-pointer group relative"
                >
                  {showOfficialStamp && effectiveChurchStampUrl && (
                    <img src={effectiveChurchStampUrl} alt="Cachet" className="h-14 w-14 object-contain opacity-90" />
                  )}
                  {signatory2SignatureUrl ? (
                    <img src={signatory2SignatureUrl} alt="Signature" className="h-11 object-contain" />
                  ) : (
                    <span className="font-serif italic font-bold text-amber-950 text-sm flex items-center gap-1.5">
                      <span>{signatory2Name}</span>
                      <PenTool className="w-3 h-3 text-amber-700 no-print opacity-70 group-hover:opacity-100" />
                    </span>
                  )}
                </button>
                <div className="w-36 h-0.5 bg-slate-300 mx-auto"></div>
                <span className="text-[10px] font-semibold text-slate-600 block">{signatory2Name}</span>
              </div>
            </div>

            {/* Stamp & Date */}
            <div className="flex items-center justify-between text-[10px] text-slate-400 pt-2 border-t border-slate-100">
              <span>Délivré le : {formatDate(issueDate)}</span>
              <span className="flex items-center gap-1 text-emerald-700 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" /> Registre Officiel • {config.acronym}
              </span>
            </div>
          </div>
        </div>
        </div>

        {/* Footer info */}
        <div className="bg-slate-50 dark:bg-slate-950/70 px-6 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between no-print shrink-0">
          <div className="text-[11px] text-slate-500">
            Cliquez sur une signature pour signer directement ou réutiliser une signature conservée.
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
          >
            Fermer
          </button>
        </div>

      </div>

      <SignatureQuickModal
        isOpen={activeSigSlot !== null}
        onClose={() => setActiveSigSlot(null)}
        title={activeSigSlot === 'sig1' ? signatory1Title : signatory2Title}
        subtitle="Signez ou choisissez une signature conservée. Elle sera mémorisée pour les prochains diplômes."
        initialSignatureUrl={activeSigSlot === 'sig1' ? signatory1SignatureUrl : signatory2SignatureUrl}
        config={config}
        ownerLabel={activeSigSlot === 'sig1' ? signatory1Name : signatory2Name}
        ownerRole={activeSigSlot === 'sig1' ? signatory1Title : signatory2Title}
        onApplySignature={(url) => {
          if (activeSigSlot === 'sig1') {
            setSignatory1SignatureUrl(url);
            SignatureService.setDocumentSlotSignature('certificate-signatory-1', url);
          } else if (activeSigSlot === 'sig2') {
            setSignatory2SignatureUrl(url);
            SignatureService.saveRoleSignature('pasteur', url, {
              collaboratorName: signatory2Name,
              config,
              docSlotKey: 'certificate-signatory-2',
            });
          }
        }}
      />
    </div>
  );
};
