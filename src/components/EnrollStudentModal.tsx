import React, { useState, useMemo, useEffect } from 'react';
import { Member, TrainingProgram, StudentEnrollment } from '../types';
import { StorageService } from '../services/storage';
import { getRecommendedDepartmentByAgeAndGender } from '../lib/ageGroups';
import { X, UserPlus, Save, AlertCircle, Search, UserCheck, CheckCircle2, User } from 'lucide-react';

interface EnrollStudentModalProps {
  program: TrainingProgram;
  members: Member[];
  onClose: () => void;
  onEnroll: (programOrId: TrainingProgram | string, enrollment: StudentEnrollment) => void;
}

export const EnrollStudentModal: React.FC<EnrollStudentModalProps> = ({
  program,
  members,
  onClose,
  onEnroll,
}) => {
  const [enrollMode, setEnrollMode] = useState<'existing' | 'new'>('existing');
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New Student on-the-fly fields
  const [newFirstName, setNewFirstName] = useState('');
  const [newLastName, setNewLastName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newGender, setNewGender] = useState<'M' | 'F'>('M');
  const [newDepartment, setNewDepartment] = useState('');

  // Filter members not yet enrolled safely
  const currentEnrollments = program.enrollments || [];
  const enrolledMemberIds = useMemo(() => new Set(currentEnrollments.map((e) => e.memberId)), [currentEnrollments]);
  const availableMembers = useMemo(() => members.filter((m) => !enrolledMemberIds.has(m.id)), [members, enrolledMemberIds]);

  const filteredMembers = useMemo(() => {
    if (!searchQuery.trim()) return availableMembers;
    const q = searchQuery.toLowerCase();
    return availableMembers.filter(
      (m) =>
        m.firstName.toLowerCase().includes(q) ||
        m.lastName.toLowerCase().includes(q) ||
        m.matricule?.toLowerCase().includes(q) ||
        m.phone?.includes(q) ||
        m.department?.toLowerCase().includes(q)
    );
  }, [availableMembers, searchQuery]);

  // Automatically select the first available member if not selected yet
  useEffect(() => {
    if (enrollMode === 'existing' && availableMembers.length > 0 && !selectedMemberId) {
      setSelectedMemberId(availableMembers[0].id);
    }
  }, [availableMembers, enrollMode, selectedMemberId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    let targetMemberId = selectedMemberId;

    if (enrollMode === 'new') {
      if (!newFirstName.trim() || !newLastName.trim()) {
        setError('Veuillez renseigner le nom et le prénom du nouvel apprenant.');
        return;
      }
      try {
        setIsSubmitting(true);
        const createdMember = StorageService.addMember({
          firstName: newFirstName.trim(),
          lastName: newLastName.trim(),
          gender: newGender,
          phone: newPhone.trim() || 'Non renseigné',
          email: '',
          address: '',
          city: 'Abidjan',
          status: 'nouveau',
          department: (newDepartment.trim() || getRecommendedDepartmentByAgeAndGender({ gender: newGender })) as any,
          cellGroup: 'Cellule Béthel - Riviera',
          joinDate: new Date().toISOString().split('T')[0],
          isBaptized: false,
          maritalStatus: 'Célibataire',
        });
        targetMemberId = createdMember.id;
      } catch (err: any) {
        setIsSubmitting(false);
        setError(err.message || 'Erreur lors de la création du profil étudiant.');
        return;
      }
    } else {
      if (!targetMemberId) {
        if (availableMembers.length === 0) {
          setError('Tous les fidèles sont déjà inscrits. Basculez sur "Nouvel Apprenant" pour créer un profil.');
        } else {
          setError('Veuillez sélectionner un membre à inscrire dans la liste.');
        }
        return;
      }
    }

    setIsSubmitting(true);

    const newEnrollment: StudentEnrollment = {
      memberId: targetMemberId,
      enrollmentDate: new Date().toISOString().split('T')[0],
      completedModules: [],
      attendanceRate: 100,
      status: 'en_cours',
      grades: [],
    };

    try {
      onEnroll(program, newEnrollment);
      onClose();
    } catch (err: any) {
      setIsSubmitting(false);
      setError(err.message || 'Erreur lors de l\'enregistrement de l\'inscription.');
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 my-auto"
      >
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-4 sm:p-5 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center shadow-inner">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold font-serif text-base text-white">Inscrire un Étudiant / Apprenant</h3>
              <p className="text-xs text-slate-400 truncate max-w-[280px]">
                {program.code} • {program.title}
              </p>
            </div>
          </div>
          <button 
            type="button"
            onClick={onClose} 
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switch: Existing Member vs New Student */}
        <div className="bg-slate-100 p-1.5 flex gap-1 border-b border-slate-200 shrink-0">
          <button
            type="button"
            onClick={() => {
              setEnrollMode('existing');
              setError('');
            }}
            className={`flex-1 py-2 px-3 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 ${
              enrollMode === 'existing'
                ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck className="w-4 h-4 text-amber-600" />
            <span>Fidèle de l'Église ({availableMembers.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEnrollMode('new');
              setError('');
            }}
            className={`flex-1 py-2 px-3 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 ${
              enrollMode === 'new'
                ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserPlus className="w-4 h-4 text-amber-600" />
            <span>Nouvel Apprenant / Externe</span>
          </button>
        </div>

        {error && (
          <div className="m-4 mb-0 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2.5 shrink-0">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span className="font-medium">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 text-xs overflow-y-auto flex-1 min-h-0">
          
          {enrollMode === 'existing' ? (
            <div className="space-y-3">
              {availableMembers.length === 0 ? (
                <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 space-y-2">
                  <p className="font-semibold">
                    Tous les membres actuels de l'église sont déjà inscrits à ce cursus !
                  </p>
                  <p className="text-[11px] text-amber-700">
                    Pour inscrire un nouvel étudiant ou un auditeur extérieur, cliquez sur l'onglet <strong>« Nouvel Apprenant / Externe »</strong> ci-dessus.
                  </p>
                  <button
                    type="button"
                    onClick={() => setEnrollMode('new')}
                    className="mt-1 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center gap-1.5"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    Créer et Inscrire un Nouvel Apprenant
                  </button>
                </div>
              ) : (
                <>
                  {/* Search box if many members */}
                  {availableMembers.length > 5 && (
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Search className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Rechercher par nom, matricule ou téléphone..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:outline-hidden focus:bg-white focus:ring-2 focus:ring-amber-500/40"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Sélectionner le Fidèle <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={selectedMemberId}
                      onChange={(e) => {
                        setSelectedMemberId(e.target.value);
                        setError('');
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                    >
                      <option value="">-- Choisir un fidèle dans la liste --</option>
                      {filteredMembers.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.firstName} {m.lastName} ({m.matricule}) — {m.department}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Prénom <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newFirstName}
                    onChange={(e) => setNewFirstName(e.target.value)}
                    placeholder="Ex: Samuel"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nom de Famille <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newLastName}
                    onChange={(e) => setNewLastName(e.target.value)}
                    placeholder="Ex: KOUASSI"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Téléphone (WhatsApp)
                  </label>
                  <input
                    type="tel"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="Ex: +225 07 00 00 00 00"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Sexe
                  </label>
                  <select
                    value={newGender}
                    onChange={(e) => setNewGender(e.target.value as 'M' | 'F')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                  >
                    <option value="M">Masculin (Homme)</option>
                    <option value="F">Féminin (Femme)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Département (auto selon âge/sexe si vide)
                </label>
                <input
                  type="text"
                  value={newDepartment}
                  onChange={(e) => setNewDepartment(e.target.value)}
                  placeholder={`Auto : ${getRecommendedDepartmentByAgeAndGender({ gender: newGender })}`}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                />
              </div>
            </div>
          )}

          {/* Program details reminder */}
          <div className="p-3 bg-amber-50/60 rounded-2xl border border-amber-200/80 space-y-1 text-slate-700">
            <div className="font-bold text-amber-950 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" />
              <span>{program.code} — {program.title}</span>
            </div>
            <div className="text-[11px] text-slate-600">
              Formateur: <strong>{program.instructorName}</strong> • {program.schedule}
            </div>
            <div className="text-[11px] text-slate-500">
              {program.modules?.length || 0} modules pédagogiques à valider avec relevé officiel de notes.
            </div>
          </div>

          {/* Submit Actions */}
          <div className="pt-3 border-t border-slate-200 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSubmitting || (enrollMode === 'existing' && availableMembers.length === 0)}
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-slate-950 font-bold disabled:opacity-50 flex items-center gap-2 cursor-pointer shadow-md transition-all"
            >
              <Save className="w-4 h-4" />
              <span>{isSubmitting ? 'Inscription en cours...' : 'Confirmer l\'Inscription'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
