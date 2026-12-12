import React, { useState } from 'react';
import { Member, TrainingProgram, StudentEnrollment, ChurchConfig } from '../types';
import { formatDate } from '../lib/formatters';
import { 
  X, 
  Printer, 
  FileText, 
  Award, 
  CheckCircle2, 
  GraduationCap, 
  Cross,
  Calendar,
  User,
  ShieldCheck,
  PenTool
} from 'lucide-react';
import { computeStudentAverage, computeMentionFromAverage } from '../lib/categoryHelpers';
import { SignatureQuickModal } from './SignatureQuickModal';
import { SignatureService } from '../services/signatureService';

interface StudentTranscriptModalProps {
  isOpen: boolean;
  member: Member;
  program: TrainingProgram;
  enrollment: StudentEnrollment;
  config: ChurchConfig;
  onClose: () => void;
  onOpenCertificate?: () => void;
}

export const StudentTranscriptModal: React.FC<StudentTranscriptModalProps> = ({
  isOpen,
  member,
  program,
  enrollment,
  config,
  onClose,
  onOpenCertificate,
}) => {
  const [academicSigUrl, setAcademicSigUrl] = useState<string | undefined>(() =>
    SignatureService.getDocumentSlotSignature('transcript-academic-director')
  );
  const [pastorSigUrl, setPastorSigUrl] = useState<string | undefined>(() =>
    SignatureService.resolveRoleSignature('pasteur', config, config.leadPastor, 'transcript-pastor')
  );
  const [sigSlot, setSigSlot] = useState<'academic' | 'pastor' | null>(null);
  const effectiveStampUrl = SignatureService.resolveRoleStamp('pasteur', config, {
    collaboratorName: config.leadPastor,
  });

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const grades = enrollment.grades || [];
  const stats = computeStudentAverage(grades);
  const mention = enrollment.grade || computeMentionFromAverage(stats.average);
  const issueDate = enrollment.certificationDate || new Date().toISOString().slice(0, 10);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[60] overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 my-auto"
      >
        
        {/* Controls - Hidden on print */}
        <div className="bg-slate-900 px-4 sm:px-6 py-3.5 text-white flex items-center justify-between no-print border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-amber-400" />
            <span className="font-bold text-xs sm:text-sm tracking-wide">
              Relevé de Notes Académique & Mentions Officielles
            </span>
          </div>

          <div className="flex items-center gap-2">
            {onOpenCertificate && (
              <button
                onClick={onOpenCertificate}
                className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Award className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Voir le Diplôme</span>
              </button>
            )}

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

        {/* Printable Transcript Paper */}
        <div className="p-3 sm:p-6 bg-slate-100 dark:bg-slate-950 print:bg-white print:p-0 overflow-y-auto min-h-0 flex-1">
          <div 
            id="midf-printable-transcript"
            className="w-full max-w-4xl mx-auto bg-white keep-white p-6 sm:p-10 rounded-2xl border border-slate-300 print:border-none shadow-lg print:shadow-none space-y-6 text-slate-800"
          >
            {/* Header with church emblem */}
            <div className="border-b-2 border-slate-900 pb-5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl border border-amber-600/40 p-1 flex items-center justify-center overflow-hidden bg-white shrink-0">
                    {config.logoUrl ? (
                      <img src={config.logoUrl} alt={config.churchName} className="w-full h-full object-contain" />
                    ) : (
                      <div className="w-full h-full bg-amber-600 text-white flex items-center justify-center font-bold font-serif text-xl">
                        {config.acronym}
                      </div>
                    )}
                  </div>
                  <div>
                    <h1 className="font-serif font-black text-lg sm:text-xl text-slate-900 tracking-tight uppercase">
                      {config.churchName}
                    </h1>
                    <p className="text-xs font-bold text-amber-800 tracking-wider font-mono">
                      {config.acronym} • INSTITUT DE FORMATION BIBLIQUE & DISCIPULAT
                    </p>
                    <p className="text-[11px] text-slate-500 italic">
                      {config.address} • Tél: {config.phone} • Email: {config.email}
                    </p>
                  </div>
                </div>

                <div className="text-right hidden sm:block">
                  <div className="inline-block bg-slate-900 text-amber-400 px-3 py-1 rounded-lg font-mono text-xs font-bold">
                    OFFICIEL
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono mt-1">
                    Réf : REL-{member.matricule}-{program.code}
                  </div>
                </div>
              </div>

              {/* Title Banner */}
              <div className="mt-6 text-center py-2 bg-slate-900 text-white rounded-xl">
                <h2 className="text-base sm:text-lg font-serif font-black tracking-widest uppercase text-amber-400">
                  RELEVÉ DE NOTES & ÉVALUATION ACADÉMIQUE
                </h2>
                <p className="text-[11px] text-slate-300 tracking-wider uppercase">
                  Session Académique & Spirituelle
                </p>
              </div>
            </div>

            {/* Student & Program Info Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div className="space-y-1.5">
                <div className="font-bold uppercase tracking-wider text-slate-500 text-[10px]">
                  Renseignements sur l'Apprenant
                </div>
                <div className="flex items-center gap-3">
                  {member.photoUrl ? (
                    <img src={member.photoUrl} alt="" className="w-12 h-12 rounded-full object-cover border border-slate-300" />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-amber-600 text-white font-bold flex items-center justify-center text-sm">
                      {member.firstName[0]}{member.lastName[0]}
                    </div>
                  )}
                  <div>
                    <div className="text-base font-bold text-slate-900 font-serif">
                      {member.firstName} {member.lastName}
                    </div>
                    <div className="font-mono text-slate-600 font-medium">
                      Matricule : <strong className="text-slate-900">{member.matricule}</strong>
                    </div>
                    <div className="text-slate-500">
                      Département : {member.department} • {member.phone}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-1 sm:border-l sm:border-slate-200 sm:pl-4">
                <div className="font-bold uppercase tracking-wider text-slate-500 text-[10px]">
                  Programme de Formation
                </div>
                <div className="font-bold text-sm text-slate-900 font-serif">
                  {program.title}
                </div>
                <div className="text-slate-600">
                  Code : <strong className="font-mono">{program.code}</strong> • {program.level}
                </div>
                <div className="text-slate-600">
                  Enseignant Référant : {program.instructorName}
                </div>
                <div className="text-slate-500 text-[11px]">
                  Période : {formatDate(program.startDate)} au {formatDate(program.endDate)}
                </div>
              </div>
            </div>

            {/* Grades Table */}
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                Détail des Épreuves Évaluées selon le Barème
              </div>

              <div className="border border-slate-300 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-300 text-slate-700 font-bold">
                      <th className="p-3 w-8 text-center">N°</th>
                      <th className="p-3">Matière / Épreuve</th>
                      <th className="p-3 text-center">Type</th>
                      <th className="p-3 text-center">Date</th>
                      <th className="p-3 text-center">Barème</th>
                      <th className="p-3 text-center">Note Réelle</th>
                      <th className="p-3 text-center font-bold text-slate-900">Sur 20</th>
                      <th className="p-3 text-center">Coeff</th>
                      <th className="p-3 text-center">Points (Note × Coeff)</th>
                      <th className="p-3">Appréciation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {grades.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="p-6 text-center text-slate-500 italic">
                          Aucune note enregistrée pour cet apprenant.
                        </td>
                      </tr>
                    ) : (
                      grades.map((g, idx) => {
                        const max = g.maxScore || 20;
                        const on20 = Math.round((g.score / max) * 20 * 100) / 100;
                        const coeff = g.coefficient || 1;
                        const weightedPoints = Math.round(on20 * coeff * 100) / 100;

                        return (
                          <tr key={g.id} className="hover:bg-slate-50/50">
                            <td className="p-2.5 text-center font-mono text-slate-400">{idx + 1}</td>
                            <td className="p-2.5 font-bold text-slate-900">{g.title}</td>
                            <td className="p-2.5 text-center">
                              <span className="capitalize text-[10.5px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                                {g.type}
                              </span>
                            </td>
                            <td className="p-2.5 text-center text-slate-500 font-mono text-[11px]">{g.date}</td>
                            <td className="p-2.5 text-center font-mono text-slate-600">/{max}</td>
                            <td className="p-2.5 text-center font-mono font-bold text-slate-800">{g.score}</td>
                            <td className="p-2.5 text-center font-mono font-black text-slate-900">
                              <span className={on20 >= 10 ? 'text-emerald-700' : 'text-rose-600'}>
                                {on20}
                              </span>
                            </td>
                            <td className="p-2.5 text-center font-mono font-bold text-indigo-700">{coeff}</td>
                            <td className="p-2.5 text-center font-mono font-bold text-slate-900">{weightedPoints}</td>
                            <td className="p-2.5 text-slate-600 italic text-[11px]">
                              {g.remarks || '—'}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100 font-bold border-t-2 border-slate-300 text-slate-800">
                      <td colSpan={7} className="p-3 text-right uppercase tracking-wider text-slate-600">
                        Total des Coefficients & Points Cumulés :
                      </td>
                      <td className="p-3 text-center font-mono font-black text-indigo-800 text-sm">
                        {stats.totalCoeff}
                      </td>
                      <td className="p-3 text-center font-mono font-black text-slate-900 text-sm">
                        {stats.totalPointsOn20}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Synthesis Results Card */}
            <div className="p-5 rounded-2xl bg-amber-50/70 border-2 border-amber-300/80 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
              <div className="text-center sm:text-left">
                <div className="text-[10px] font-bold text-amber-900 uppercase tracking-widest">
                  Moyenne Générale Pondérée
                </div>
                <div className="text-3xl font-black font-serif text-amber-950 mt-1 flex items-baseline justify-center sm:justify-start gap-1.5">
                  <span>{stats.average}</span>
                  <span className="text-base text-amber-700 font-bold font-mono">/ 20</span>
                </div>
                <div className="text-[11px] text-amber-800 font-semibold mt-0.5">
                  ({Math.round((stats.average / 20) * 100)} % de réussite)
                </div>
              </div>

              <div className="text-center border-y sm:border-y-0 sm:border-x border-amber-200 py-3 sm:py-0">
                <div className="text-[10px] font-bold text-amber-900 uppercase tracking-widest">
                  Mention Officielle Attribuée
                </div>
                <div className="text-lg font-black font-serif text-emerald-800 mt-1 uppercase">
                  {mention}
                </div>
                <div className="text-[10px] text-slate-600 mt-0.5">
                  Décernée par le Jury d'Examen
                </div>
              </div>

              <div className="text-center sm:text-right">
                <div className="text-[10px] font-bold text-amber-900 uppercase tracking-widest">
                  Statut de l'Apprenant
                </div>
                <div className="mt-1">
                  {stats.average >= 10 ? (
                    <span className="inline-block bg-emerald-700 text-white text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider">
                      ★ ADMIS AVEC DIPLÔME
                    </span>
                  ) : (
                    <span className="inline-block bg-rose-600 text-white text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider">
                      NON ADMIS / EN COURS
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-slate-500 mt-1">
                  Assiduité aux cours : {enrollment.attendanceRate}%
                </div>
              </div>
            </div>

            {/* Pastoral Comments */}
            {enrollment.instructorNotes && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div className="font-bold text-slate-800 uppercase tracking-wider text-[10px] mb-1">
                  Avis du Conseil Pastoral & Observations
                </div>
                <p className="text-slate-700 italic leading-relaxed">
                  « {enrollment.instructorNotes} »
                </p>
              </div>
            )}

            {/* Official Signatures & Stamp */}
            <div className="pt-6 border-t-2 border-slate-900 grid grid-cols-1 sm:grid-cols-3 gap-6 text-center text-xs">
              <div className="space-y-1">
                <div className="text-slate-500 font-medium text-[11px]">Délivré le :</div>
                <div className="font-bold font-mono text-slate-900">{formatDate(issueDate)}</div>
                <div className="text-[10px] text-slate-400">À {config.address.split(',')[0] || 'Abidjan'}</div>
              </div>

              <div className="space-y-2">
                <div className="font-bold uppercase tracking-wider text-slate-700 text-[11px]">
                  Le Directeur des Études & Formation
                </div>
                <button
                  type="button"
                  onClick={() => setSigSlot('academic')}
                  title="Cliquer pour signer ou choisir une signature conservée"
                  className="h-16 w-full flex items-center justify-center cursor-pointer group"
                >
                  {academicSigUrl ? (
                    <img src={academicSigUrl} alt="Signature Académique" className="max-h-14 max-w-[150px] object-contain" />
                  ) : (
                    <div className="text-[11px] font-serif italic text-slate-500 border-b border-dashed border-slate-400 px-6 pb-1 flex items-center gap-1">
                      <span>Signature Académique</span>
                      <PenTool className="w-3 h-3 text-blue-600 no-print opacity-75 group-hover:opacity-100" />
                    </div>
                  )}
                </button>
                <div className="text-[10px] text-slate-500">Comité Pédagogique {config.acronym}</div>
              </div>

              <div className="space-y-2">
                <div className="font-bold uppercase tracking-wider text-slate-700 text-[11px]">
                  {config.signatoryTitle || 'Le Pasteur Principal'}
                </div>
                <button
                  type="button"
                  onClick={() => setSigSlot('pastor')}
                  title="Cliquer pour signer ou choisir une signature conservée"
                  className="h-16 w-full flex items-center justify-center gap-2 cursor-pointer group"
                >
                  {pastorSigUrl && (
                    <img src={pastorSigUrl} alt="Signature" className="h-12 object-contain" />
                  )}
                  {effectiveStampUrl && (
                    <img src={effectiveStampUrl} alt="Cachet" className="h-14 w-14 object-contain opacity-90" />
                  )}
                  {!pastorSigUrl && !effectiveStampUrl && (
                    <div className="text-[11px] font-serif italic text-slate-500 border-b border-dashed border-slate-400 px-6 pb-1 flex items-center gap-1">
                      <span>Cachet & Signature Pastorale</span>
                      <PenTool className="w-3 h-3 text-amber-700 no-print opacity-75 group-hover:opacity-100" />
                    </div>
                  )}
                </button>
                <div className="font-bold text-slate-900 font-serif text-xs">
                  {config.leadPastor}
                </div>
              </div>
            </div>

            {/* Footer Notice */}
            <div className="pt-4 text-center text-[10px] text-slate-400 border-t border-slate-200">
              Ce document est un relevé de notes officiel certifié par {config.churchName}. 
              Toute altération ou surcharge rend ce relevé nul et non avenu.
            </div>

          </div>
        </div>

      </div>

      <SignatureQuickModal
        isOpen={sigSlot !== null}
        onClose={() => setSigSlot(null)}
        title={
          sigSlot === 'academic'
            ? 'Signature — Directeur des Études & Formation'
            : (config.signatoryTitle || 'Signature du Pasteur Principal')
        }
        subtitle="Signez ou sélectionnez une signature conservée pour vos relevés de notes."
        initialSignatureUrl={sigSlot === 'academic' ? academicSigUrl : pastorSigUrl}
        config={config}
        ownerLabel={sigSlot === 'academic' ? 'Directeur des Études' : (config.leadPastor || 'Pasteur Principal')}
        ownerRole={sigSlot === 'academic' ? 'Formation' : 'Direction Pastorale'}
        onApplySignature={(url) => {
          if (sigSlot === 'academic') {
            setAcademicSigUrl(url);
            SignatureService.setDocumentSlotSignature('transcript-academic-director', url);
          } else if (sigSlot === 'pastor') {
            setPastorSigUrl(url);
            SignatureService.setDocumentSlotSignature('transcript-pastor', url);
          }
        }}
      />
    </div>
  );
};
