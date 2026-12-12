import React, { useState } from 'react';
import { Member, PastoralCareRecord, PastoralCareAttachment, ChurchConfig } from '../types';
import { 
  X, 
  HeartHandshake, 
  FileText, 
  Calendar, 
  User, 
  BookOpen, 
  ShieldCheck, 
  Paperclip, 
  Trash2, 
  Printer, 
  Save, 
  Sparkles,
  Download,
  AlertCircle
} from 'lucide-react';
import { PrintPreviewModal } from './PrintPreviewModal';

interface AddEditPastoralCareModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: Member[];
  config: ChurchConfig;
  recordToEdit?: PastoralCareRecord | null;
  initialMemberId?: string;
  onSave: (recordData: Omit<PastoralCareRecord, 'id' | 'createdAt'>, id?: string) => void;
}

export const AddEditPastoralCareModal: React.FC<AddEditPastoralCareModalProps> = ({
  isOpen,
  onClose,
  members,
  config,
  recordToEdit,
  initialMemberId,
  onSave,
}) => {
  const isEditing = !!recordToEdit;

  const [memberId, setMemberId] = useState<string>(
    recordToEdit?.memberId || initialMemberId || (members[0]?.id || '')
  );
  const [date, setDate] = useState<string>(
    recordToEdit?.date || new Date().toISOString().split('T')[0]
  );
  const [counselorName, setCounselorName] = useState<string>(
    recordToEdit?.counselorName || config.leadPastor || 'Pasteur Principal'
  );
  const [sessionType, setSessionType] = useState<string>(
    recordToEdit?.sessionType || 'Cure d\'âme'
  );
  const [status, setStatus] = useState<PastoralCareRecord['status']>(
    recordToEdit?.status || 'en_cours'
  );
  const [spiritualIssues, setSpiritualIssues] = useState<string>(
    recordToEdit?.spiritualIssues || ''
  );
  const [interviewNotes, setInterviewNotes] = useState<string>(
    recordToEdit?.interviewNotes || ''
  );
  const [scripturesGiven, setScripturesGiven] = useState<string>(
    recordToEdit?.scripturesGiven || ''
  );
  const [deliveranceSteps, setDeliveranceSteps] = useState<string>(
    recordToEdit?.deliveranceSteps || ''
  );
  const [followUpRecommendations, setFollowUpRecommendations] = useState<string>(
    recordToEdit?.followUpRecommendations || ''
  );
  const [attachedDocument, setAttachedDocument] = useState<PastoralCareAttachment | undefined>(
    recordToEdit?.attachedDocument
  );

  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [error, setError] = useState<string>('');

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const selectedMember = members.find((m) => m.id === memberId);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const extension = file.name.split('.').pop()?.toLowerCase();
    let type: PastoralCareAttachment['type'] = 'autre';
    if (extension === 'pdf') type = 'pdf';
    else if (extension === 'doc' || extension === 'docx') type = 'doc';

    const reader = new FileReader();
    reader.onload = () => {
      setAttachedDocument({
        name: file.name,
        type,
        size: file.size,
        dataUrl: reader.result as string,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAttachment = () => {
    setAttachedDocument(undefined);
  };

  const handleDownloadAttachment = () => {
    if (!attachedDocument?.dataUrl) return;
    const a = document.createElement('a');
    a.href = attachedDocument.dataUrl;
    a.download = attachedDocument.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberId) {
      setError('Veuillez sélectionner un membre.');
      return;
    }
    if (!counselorName.trim()) {
      setError('Veuillez renseigner le nom de l\'officiant / conseiller pastoral.');
      return;
    }

    const memberName = selectedMember ? `${selectedMember.firstName} ${selectedMember.lastName}` : 'Membre';
    const matricule = selectedMember?.matricule;

    onSave(
      {
        memberId,
        memberName,
        matricule,
        date,
        counselorName: counselorName.trim(),
        sessionType,
        spiritualIssues: spiritualIssues.trim(),
        interviewNotes: interviewNotes.trim(),
        scripturesGiven: scripturesGiven.trim(),
        deliveranceSteps: deliveranceSteps.trim(),
        followUpRecommendations: followUpRecommendations.trim(),
        isConfidential: true,
        status,
        attachedDocument,
      },
      recordToEdit?.id
    );

    onClose();
  };

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto"
      >
        <div 
          className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-3xl max-h-[92vh] my-auto flex flex-col overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="p-4 sm:p-5 bg-linear-to-r from-purple-700 via-indigo-700 to-slate-900 text-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center backdrop-blur-xs text-white">
                <HeartHandshake className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <h3 className="font-bold text-base">
                  {isEditing ? 'Modifier la Fiche de Cure d\'Âme' : 'Nouvelle Fiche de Cure d\'Âme & Délivrance'}
                </h3>
                <p className="text-xs text-purple-200 mt-0.5">
                  Dossier pastoral confidentiel • {config.churchName}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPrintPreview(true)}
                className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Aperçu avant impression"
              >
                <Printer className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Aperçu Avant Impression</span>
              </button>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Form Body */}
          <form onSubmit={handleSubmit} className="flex-1 min-h-0 overflow-y-auto p-5 space-y-5">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            {/* Top row: Member selection & Date */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Membre concerné *
                </label>
                <select
                  value={memberId}
                  onChange={(e) => setMemberId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  required
                >
                  <option value="">Sélectionner un membre...</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.firstName} {m.lastName.toUpperCase()} ({m.matricule})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Date de l'entretien *
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Statut du dossier
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                >
                  <option value="en_cours">En cours de suivi</option>
                  <option value="suivi_requis">Suivi prioritaire requis</option>
                  <option value="clôturé">Clôturé avec succès</option>
                </select>
              </div>
            </div>

            {/* Row 2: Counselor and Session Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Conseiller pastoral / Pasteur officiant *
                </label>
                <input
                  type="text"
                  value={counselorName}
                  onChange={(e) => setCounselorName(e.target.value)}
                  placeholder="Ex: Pasteur Principal, Ancien de Délivrance..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Type d'intervention pastorale
                </label>
                <select
                  value={sessionType}
                  onChange={(e) => setSessionType(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                >
                  <option value="Cure d'âme">Cure d'âme approfondie</option>
                  <option value="Délivrance">Délivrance & Brisement de liens</option>
                  <option value="Conseil Conjugal">Conseil Conjugal & Famille</option>
                  <option value="Orientation Spirituelle">Orientation Spirituelle & Vocation</option>
                  <option value="Guérison Intérieure">Guérison Intérieure & Pardon</option>
                  <option value="Autre">Autre accompagnement</option>
                </select>
              </div>
            </div>

            {/* Motifs et Antécédents */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Motifs de la consultation / Antécédents spirituels ou personnels
              </label>
              <textarea
                value={spiritualIssues}
                onChange={(e) => setSpiritualIssues(e.target.value)}
                rows={2}
                placeholder="Ex: Oppression nocturne, blocages financiers ancestraux, réconciliation familiale, brisement de pactes..."
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>

            {/* Notes Confidentielles d'entretien */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Compte-rendu confidentiel de l'entretien pastoral
              </label>
              <textarea
                value={interviewNotes}
                onChange={(e) => setInterviewNotes(e.target.value)}
                rows={3}
                placeholder="Révélations, confessions faites sous le sceau pastoral, constatations spirituelles..."
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>

            {/* Prescriptions spirituelles & Prières */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Passages bibliques prescrits à méditer
                </label>
                <textarea
                  value={scripturesGiven}
                  onChange={(e) => setScripturesGiven(e.target.value)}
                  rows={2}
                  placeholder="Ex: Psaumes 91, Galates 3:13, Colossiens 2:14-15, Ésaïe 54:17..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Prières de délivrance & Actions prophétiques
                </label>
                <textarea
                  value={deliveranceSteps}
                  onChange={(e) => setDeliveranceSteps(e.target.value)}
                  rows={2}
                  placeholder="Ex: Onction d'huile, renonciation aux idoles familiales, jeûne de 3 jours..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Recommandations de suivi */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Recommandations & Suivi pastoral ultérieur
              </label>
              <input
                type="text"
                value={followUpRecommendations}
                onChange={(e) => setFollowUpRecommendations(e.target.value)}
                placeholder="Ex: Prochain rendez-vous le 25 du mois, intégration cellule de prière..."
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>

            {/* ATTACHMENT: Word (.doc/.docx) or PDF (.pdf) */}
            <div className="p-4 rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/50">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Paperclip className="w-4 h-4 text-indigo-600" />
                  <span className="text-xs font-bold text-indigo-900">
                    Insérer une Fiche Word (.doc/.docx) ou PDF (.pdf)
                  </span>
                </div>
                <span className="text-[10px] text-indigo-600 font-medium">
                  Imprimable & téléchargeable à tout moment
                </span>
              </div>

              {attachedDocument ? (
                <div className="p-3 bg-white rounded-xl border border-indigo-200 flex items-center justify-between">
                  <div className="flex items-center gap-2.5 truncate">
                    <FileText className="w-5 h-5 text-indigo-600 shrink-0" />
                    <div className="truncate">
                      <p className="text-xs font-bold text-slate-800 truncate">
                        {attachedDocument.name}
                      </p>
                      <p className="text-[10px] text-slate-500 uppercase">
                        Format {attachedDocument.type} • {attachedDocument.size ? `${(attachedDocument.size / 1024).toFixed(1)} Ko` : 'Fichier lié'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleDownloadAttachment}
                      className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                      title="Télécharger"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveAttachment}
                      className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="Supprimer la pièce jointe"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="flex flex-col items-center justify-center p-4 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl cursor-pointer transition-colors">
                    <FileText className="w-6 h-6 text-indigo-400 mb-1" />
                    <span className="text-xs font-semibold text-indigo-800">
                      Cliquer pour insérer un document Word ou PDF
                    </span>
                    <span className="text-[10px] text-slate-400 mt-0.5">
                      Formats supportés : .pdf, .docx, .doc (jusqu'à 15 Mo)
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              )}
            </div>

            {/* Confidentiality Warning */}
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-2 text-xs text-amber-900">
              <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                <strong>Confidentialité Pastorale :</strong> Ce document est protégé par le secret ecclésiastique. Seuls le Pasteur et le Secrétariat autorisé y ont accès.
              </span>
            </div>

            {/* Action buttons */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowPrintPreview(true)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4 text-slate-600" />
                <span>Aperçu Avant Impression</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold text-xs transition-colors cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Enregistrer la Fiche</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* PRINT PREVIEW MODAL */}
      {showPrintPreview && (
        <PrintPreviewModal
          isOpen={showPrintPreview}
          onClose={() => setShowPrintPreview(false)}
          title={`Fiche de Cure d'Âme - ${selectedMember?.firstName || ''} ${selectedMember?.lastName || ''}`}
          config={config}
        >
          <div className="space-y-6">
            <div className="text-center border-b border-slate-200 pb-3">
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 block">
                DOSSIER PASTORAL CONFIDENTIEL
              </span>
              <h2 className="text-lg font-bold uppercase tracking-tight text-slate-900 mt-1">
                FICHE OFFICIELLE DE CURE D'ÂME & DE DÉLIVRANCE
              </h2>
              <p className="text-xs text-slate-600 italic">
                Sous le sceau du secret pastoral ecclésiastique
              </p>
            </div>

            {/* Member and Session Metadata Box */}
            <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
              <div>
                <p className="text-slate-500 font-medium">Membre :</p>
                <p className="font-bold text-slate-900 text-sm">
                  {selectedMember ? `${selectedMember.firstName} ${selectedMember.lastName.toUpperCase()}` : 'Non spécifié'}
                </p>
                <p className="text-slate-500 mt-1">
                  Matricule : <span className="font-mono font-semibold text-slate-800">{selectedMember?.matricule || 'N/A'}</span>
                </p>
                <p className="text-slate-500">
                  Département : <span className="font-semibold text-slate-800">{selectedMember?.department || 'N/A'}</span>
                </p>
              </div>

              <div>
                <p className="text-slate-500 font-medium">Date de l'entretien :</p>
                <p className="font-bold text-slate-900">{date}</p>
                <p className="text-slate-500 mt-1">
                  Officiant / Pasteur : <span className="font-semibold text-slate-800">{counselorName}</span>
                </p>
                <p className="text-slate-500">
                  Nature de la session : <span className="font-semibold text-indigo-700">{sessionType}</span>
                </p>
              </div>
            </div>

            {/* Sections */}
            {spiritualIssues && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  1. Motifs de Consultation & Antécédents Spirituels
                </h4>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs leading-relaxed text-slate-800 whitespace-pre-wrap">
                  {spiritualIssues}
                </div>
              </div>
            )}

            {interviewNotes && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  2. Constatations Pastorales & Entretien
                </h4>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs leading-relaxed text-slate-800 whitespace-pre-wrap">
                  {interviewNotes}
                </div>
              </div>
            )}

            {scripturesGiven && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  3. Écritures Bibliques Prescrites pour la Méditation
                </h4>
                <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-lg text-xs font-semibold text-indigo-900 whitespace-pre-wrap">
                  {scripturesGiven}
                </div>
              </div>
            )}

            {deliveranceSteps && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  4. Prières de Délivrance & Actes de Foi
                </h4>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs leading-relaxed text-slate-800 whitespace-pre-wrap">
                  {deliveranceSteps}
                </div>
              </div>
            )}

            {followUpRecommendations && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  5. Recommandations de Suivi Pastoral
                </h4>
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs font-medium text-amber-900 whitespace-pre-wrap">
                  {followUpRecommendations}
                </div>
              </div>
            )}

            {attachedDocument && (
              <div className="p-3 bg-slate-100 rounded-lg text-xs flex items-center justify-between text-slate-700">
                <span className="font-semibold">Document officiel annexe joint :</span>
                <span className="font-mono">{attachedDocument.name} ({attachedDocument.type.toUpperCase()})</span>
              </div>
            )}
          </div>
        </PrintPreviewModal>
      )}
    </>
  );
};
