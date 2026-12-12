import React, { useState } from 'react';
import { Member, TrainingProgram, StudentEnrollment, StudentEvaluationGrade, ChurchConfig } from '../types';
import { 
  X, 
  Award, 
  GraduationCap, 
  Plus, 
  Trash2, 
  Save, 
  Calculator, 
  FileText, 
  Calendar, 
  CheckCircle2, 
  AlertCircle,
  Edit2
} from 'lucide-react';
import { computeStudentAverage, computeMentionFromAverage } from '../lib/categoryHelpers';

interface GradeStudentModalProps {
  isOpen: boolean;
  member: Member;
  program: TrainingProgram;
  enrollment: StudentEnrollment;
  config: ChurchConfig;
  onClose: () => void;
  onSaveEnrollment: (programId: string, updatedEnrollment: StudentEnrollment) => void;
  onOpenTranscript?: () => void;
}

export const GradeStudentModal: React.FC<GradeStudentModalProps> = ({
  isOpen,
  member,
  program,
  enrollment,
  config,
  onClose,
  onSaveEnrollment,
  onOpenTranscript,
}) => {
  const [grades, setGrades] = useState<StudentEvaluationGrade[]>(() => {
    if (enrollment.grades && enrollment.grades.length > 0) {
      return [...enrollment.grades];
    }
    // Pre-populate with program documents if they are exams/devoirs and student has none yet
    const docEvaluations = (program.documents || [])
      .filter((d) => d.type === 'examen' || d.type === 'devoir')
      .map((d, i) => ({
        id: `ev-${d.id || i}-${Date.now()}`,
        title: d.title,
        type: d.type as any,
        score: d.maxScore ? Math.round(d.maxScore * 0.75) : 15,
        maxScore: d.maxScore || 20,
        coefficient: d.coefficient || 1,
        date: d.dueDate || new Date().toISOString().slice(0, 10),
        remarks: 'Travail satisfaisant',
      }));

    return docEvaluations.length > 0 ? docEvaluations : [
      {
        id: `ev-default-1`,
        title: 'Contrôle Continu & Devoir Pratique',
        type: 'devoir',
        score: 16,
        maxScore: 20,
        coefficient: 1,
        date: new Date().toISOString().slice(0, 10),
        remarks: 'Bonne compréhension biblique',
      },
      {
        id: `ev-default-2`,
        title: 'Examen Final de Validation Théologique',
        type: 'examen',
        score: 17.5,
        maxScore: 20,
        coefficient: 2,
        date: new Date().toISOString().slice(0, 10),
        remarks: 'Excellente maîtrise des écritures',
      },
    ];
  });

  const [instructorNotes, setInstructorNotes] = useState(enrollment.instructorNotes || '');
  const [status, setStatus] = useState<StudentEnrollment['status']>(enrollment.status);

  // Form for adding a new evaluation
  const [showAddEval, setShowAddEval] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<StudentEvaluationGrade['type']>('examen');
  const [newScore, setNewScore] = useState('16');
  const [newMaxScore, setNewMaxScore] = useState('20');
  const [newCoeff, setNewCoeff] = useState('1');
  const [newDate, setNewDate] = useState(new Date().toISOString().slice(0, 10));
  const [newRemarks, setNewRemarks] = useState('');

  // Editing existing grade state
  const [editingGradeId, setEditingGradeId] = useState<string | null>(null);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const stats = computeStudentAverage(grades);
  const calculatedMention = computeMentionFromAverage(stats.average);
  const currentMention = enrollment.grade || calculatedMention;

  const handleAddEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const parsedScore = parseFloat(newScore) || 0;
    const parsedMax = parseFloat(newMaxScore) || 20;
    const parsedCoeff = parseFloat(newCoeff) || 1;

    const newEval: StudentEvaluationGrade = {
      id: `ev-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: newTitle.trim(),
      type: newType,
      score: parsedScore,
      maxScore: parsedMax,
      coefficient: parsedCoeff,
      date: newDate,
      remarks: newRemarks.trim() || undefined,
    };

    setGrades([...grades, newEval]);
    setShowAddEval(false);
    setNewTitle('');
    setNewRemarks('');
    setNewScore('16');
  };

  const handleDeleteEvaluation = (id: string) => {
    setGrades(grades.filter((g) => g.id !== id));
  };

  const handleUpdateGradeField = (id: string, field: keyof StudentEvaluationGrade, val: any) => {
    setGrades(
      grades.map((g) => (g.id === id ? { ...g, [field]: val } : g))
    );
  };

  const handleSaveAll = () => {
    const computedStats = computeStudentAverage(grades);
    const finalMention = computeMentionFromAverage(computedStats.average);

    const updatedEnrollment: StudentEnrollment = {
      ...enrollment,
      grades,
      averageScore: computedStats.average,
      grade: finalMention,
      instructorNotes,
      status: computedStats.average >= 10 ? 'certifié' : status,
      certificationDate: computedStats.average >= 10 && !enrollment.certificationDate 
        ? new Date().toISOString().slice(0, 10) 
        : enrollment.certificationDate,
    };

    onSaveEnrollment(program.id, updatedEnrollment);
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[60] overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 my-auto"
      >
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-4 sm:p-5 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold font-serif text-base flex items-center gap-2">
                <span>Barème & Notation de l'Apprenant</span>
                <span className="text-[10px] font-mono bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full">
                  {member.matricule}
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                {member.firstName} {member.lastName} • {program.title}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content body (includes KPI synthesis so evaluations never get crushed on small screens) */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto min-h-0 flex-1">
          {/* Synthesis KPI bar */}
          <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl p-3 sm:p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs">
              <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Moyenne Générale
              </div>
              <div className="text-xl font-black text-slate-900 dark:text-white mt-0.5 flex items-baseline gap-1">
                <span>{stats.average}</span>
                <span className="text-xs text-slate-400 font-normal">/ 20</span>
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                Sur {stats.count} {stats.count > 1 ? 'épreuves' : 'épreuve'}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs">
              <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Mention Officielle
              </div>
              <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300 mt-1 truncate">
                {calculatedMention}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                Calculée selon le barème
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs">
              <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Total Coefficients
              </div>
              <div className="text-xl font-black text-indigo-700 dark:text-indigo-300 mt-0.5">
                Coeff {stats.totalCoeff}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                {stats.totalPointsOn20} pts cumulés
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs flex flex-col justify-between">
              <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Décision Académique
              </div>
              <div className="text-xs font-bold">
                {stats.average >= 10 ? (
                  <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Admis(e) & Certifié(e)
                  </span>
                ) : (
                  <span className="text-amber-700 dark:text-amber-400 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> En cours d'assimilation
                  </span>
                )}
              </div>
              {onOpenTranscript && (
                <button
                  type="button"
                  onClick={onOpenTranscript}
                  className="text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:text-blue-800 underline text-left cursor-pointer"
                >
                  Ouvrir le Relevé Officiel →
                </button>
              )}
            </div>
          </div>
          
          {/* Evaluations list */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-600" />
                Détail des Épreuves & Notes par Barème ({grades.length})
              </h4>

              <button
                type="button"
                onClick={() => setShowAddEval(!showAddEval)}
                className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1 shadow-2xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ajouter une Épreuve</span>
              </button>
            </div>

            {/* Add Evaluation Form */}
            {showAddEval && (
              <form onSubmit={handleAddEvaluation} className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl space-y-3 mb-3 animate-in fade-in">
                <div className="font-bold text-xs text-amber-950 flex items-center justify-between">
                  <span>Enregistrer une nouvelle épreuve / devoir noté</span>
                  <button type="button" onClick={() => setShowAddEval(false)} className="text-slate-400 hover:text-slate-600">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Intitulé de l'épreuve *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Devoir N°2 - La cure d'âme"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Type d'épreuve
                    </label>
                    <select
                      value={newType}
                      onChange={(e) => setNewType(e.target.value as any)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs"
                    >
                      <option value="examen">Examen Final</option>
                      <option value="devoir">Devoir / Travail Dirigé</option>
                      <option value="controle_continu">Contrôle Continu</option>
                      <option value="rattrapage">Épreuve de Rattrapage</option>
                      <option value="autre">Autre Évaluation</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Note Obtenue
                      </label>
                      <input
                        type="number"
                        step="0.25"
                        min="0"
                        max="100"
                        required
                        value={newScore}
                        onChange={(e) => setNewScore(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs font-bold text-amber-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Barème (Sur)
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        required
                        value={newMaxScore}
                        onChange={(e) => setNewMaxScore(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Coeff
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        required
                        value={newCoeff}
                        onChange={(e) => setNewCoeff(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs font-bold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Date de l'épreuve
                    </label>
                    <input
                      type="date"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Appréciation du Formateur
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Très bon travail de recherche et excellente argumentation biblique."
                      value={newRemarks}
                      onChange={(e) => setNewRemarks(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAddEval(false)}
                    className="px-3 py-1 rounded-lg bg-slate-200 text-slate-700 text-xs font-semibold"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="px-3.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-2xs"
                  >
                    Ajouter l'Épreuve
                  </button>
                </div>
              </form>
            )}

            {/* Grades Table */}
            {grades.length === 0 ? (
              <div className="p-6 text-center bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500 italic">
                Aucune note enregistrée pour le moment. Cliquez sur "Ajouter une Épreuve" pour saisir les devoirs et examens.
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 font-bold">
                      <th className="p-2.5">Épreuve</th>
                      <th className="p-2.5 text-center">Type</th>
                      <th className="p-2.5 text-center">Note / Barème</th>
                      <th className="p-2.5 text-center">Coeff</th>
                      <th className="p-2.5 text-center">Ramené sur 20</th>
                      <th className="p-2.5">Appréciation</th>
                      <th className="p-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {grades.map((g) => {
                      const on20 = Math.round((g.score / (g.maxScore || 20)) * 20 * 100) / 100;
                      return (
                        <tr key={g.id} className="hover:bg-slate-50/60">
                          <td className="p-2.5">
                            <div className="font-bold text-slate-900">{g.title}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{g.date}</div>
                          </td>
                          <td className="p-2.5 text-center">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 capitalize">
                              {g.type}
                            </span>
                          </td>
                          <td className="p-2.5 text-center">
                            <div className="flex items-center justify-center gap-1 font-mono">
                              <input
                                type="number"
                                step="0.25"
                                min="0"
                                max={g.maxScore}
                                value={g.score}
                                onChange={(e) => handleUpdateGradeField(g.id, 'score', parseFloat(e.target.value) || 0)}
                                className="w-14 text-center font-bold text-amber-900 bg-amber-50/70 border border-amber-300 rounded p-1 text-xs"
                              />
                              <span className="text-slate-400 font-bold">/</span>
                              <input
                                type="number"
                                min="1"
                                max="100"
                                value={g.maxScore}
                                onChange={(e) => handleUpdateGradeField(g.id, 'maxScore', parseFloat(e.target.value) || 20)}
                                className="w-12 text-center text-slate-600 bg-slate-50 border border-slate-200 rounded p-1 text-xs"
                              />
                            </div>
                          </td>
                          <td className="p-2.5 text-center">
                            <input
                              type="number"
                              min="1"
                              max="10"
                              value={g.coefficient}
                              onChange={(e) => handleUpdateGradeField(g.id, 'coefficient', parseFloat(e.target.value) || 1)}
                              className="w-10 text-center font-bold text-indigo-700 bg-slate-50 border border-slate-200 rounded p-1 text-xs"
                            />
                          </td>
                          <td className="p-2.5 text-center font-bold text-slate-900 font-mono">
                            <span className={on20 >= 10 ? 'text-emerald-700' : 'text-rose-600'}>
                              {on20} / 20
                            </span>
                          </td>
                          <td className="p-2.5">
                            <input
                              type="text"
                              value={g.remarks || ''}
                              onChange={(e) => handleUpdateGradeField(g.id, 'remarks', e.target.value)}
                              placeholder="Appréciation..."
                              className="w-full text-[11px] p-1 border border-slate-200 rounded bg-slate-50 focus:bg-white"
                            />
                          </td>
                          <td className="p-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteEvaluation(g.id)}
                              className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                              title="Supprimer cette épreuve"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Instructor Notes */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Observations du Collège Pastoral & Formateur Référant
            </label>
            <textarea
              rows={2}
              value={instructorNotes}
              onChange={(e) => setInstructorNotes(e.target.value)}
              placeholder="Ex: Étudiant très assidu, régulier aux cultes d'enseignement et disposé pour le ministère pastoral..."
              className="w-full p-2.5 border border-slate-300 rounded-xl text-xs bg-slate-50 focus:bg-white"
            />
          </div>

        </div>

        {/* Footer Actions */}
        <div className="bg-slate-50 border-t border-slate-200 p-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            {onOpenTranscript && (
              <button
                type="button"
                onClick={onOpenTranscript}
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 font-bold text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer"
              >
                <FileText className="w-4 h-4 text-blue-600" />
                <span>Voir le Relevé de Notes Officiel</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl bg-slate-200 text-slate-700 font-semibold text-xs cursor-pointer"
            >
              Fermer
            </button>
            <button
              type="button"
              onClick={handleSaveAll}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Enregistrer les Notes</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
