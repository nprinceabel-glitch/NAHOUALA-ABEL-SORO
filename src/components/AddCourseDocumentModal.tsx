import React, { useState, useRef, useEffect } from 'react';
import { TrainingProgram, CourseDocument, TrainingDocumentType } from '../types';
import { 
  X, 
  Upload, 
  FileText, 
  BookOpen, 
  Calendar, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  FileUp, 
  FileCheck, 
  Sparkles, 
  Paperclip, 
  Trash2, 
  Download,
  Edit,
  Save,
  Award
} from 'lucide-react';
import { 
  detectFileType, 
  formatFileSize, 
  storeDocumentBlob, 
  generateWordDocumentContent, 
  generatePdfDocumentContent,
  importSingleDocumentFromJson
} from '../services/documentStorage';

interface AddCourseDocumentModalProps {
  isOpen: boolean;
  programs: TrainingProgram[];
  defaultProgramId?: string;
  defaultType?: TrainingDocumentType;
  docToEdit?: CourseDocument | null;
  onClose: () => void;
  onSave: (programId: string, docData: Omit<CourseDocument, 'id' | 'uploadedAt'>) => void;
  onUpdate?: (programId: string, updatedDoc: CourseDocument) => void;
}

export const AddCourseDocumentModal: React.FC<AddCourseDocumentModalProps> = ({
  isOpen,
  programs,
  defaultProgramId,
  defaultType = 'cours',
  docToEdit,
  onClose,
  onSave,
  onUpdate,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  const isEditing = Boolean(docToEdit);

  const [selectedProgramId, setSelectedProgramId] = useState<string>(
    docToEdit?.programId || defaultProgramId || (programs.length > 0 ? programs[0].id : '')
  );
  const [selectedModuleId, setSelectedModuleId] = useState<string>(docToEdit?.moduleId || '');
  const [docType, setDocType] = useState<TrainingDocumentType>(docToEdit?.type || defaultType);
  const [title, setTitle] = useState<string>(docToEdit?.title || '');
  const [description, setDescription] = useState<string>(docToEdit?.description || '');
  const [dueDate, setDueDate] = useState<string>(docToEdit?.dueDate || '');
  const [author, setAuthor] = useState<string>(docToEdit?.authorOrInstructor || '');
  const [maxScore, setMaxScore] = useState<string>(docToEdit?.maxScore ? String(docToEdit.maxScore) : '20');
  const [coefficient, setCoefficient] = useState<string>(docToEdit?.coefficient ? String(docToEdit.coefficient) : '1');
  const [instructions, setInstructions] = useState<string>(docToEdit?.instructions || '');
  
  // File state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileBase64, setFileBase64] = useState<string | null>(docToEdit?.fileData || null);
  const [fileSize, setFileSize] = useState<number>(docToEdit?.fileSize || 0);
  const [fileName, setFileName] = useState<string>(docToEdit?.fileName || '');
  const [fileExtension, setFileExtension] = useState<'pdf' | 'doc' | 'docx' | 'autre'>(
    docToEdit?.fileType || 'pdf'
  );
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Reset or initialize on open / change
  useEffect(() => {
    if (isOpen) {
      if (docToEdit) {
        setSelectedProgramId(docToEdit.programId);
        setSelectedModuleId(docToEdit.moduleId || '');
        setDocType(docToEdit.type);
        setTitle(docToEdit.title);
        setDescription(docToEdit.description || '');
        setDueDate(docToEdit.dueDate || '');
        setAuthor(docToEdit.authorOrInstructor || '');
        setMaxScore(docToEdit.maxScore ? String(docToEdit.maxScore) : '20');
        setCoefficient(docToEdit.coefficient ? String(docToEdit.coefficient) : '1');
        setInstructions(docToEdit.instructions || '');
        setFileName(docToEdit.fileName);
        setFileSize(docToEdit.fileSize);
        setFileExtension(docToEdit.fileType);
        setFileBase64(docToEdit.fileData || null);
        setSelectedFile(null);
      } else {
        setSelectedProgramId(defaultProgramId || (programs.length > 0 ? programs[0].id : ''));
        setSelectedModuleId('');
        setDocType(defaultType);
        setTitle('');
        setDescription('');
        setDueDate('');
        setAuthor('');
        setMaxScore('20');
        setCoefficient('1');
        setInstructions('');
        setSelectedFile(null);
        setFileBase64(null);
        setFileSize(0);
        setFileName('');
        setFileExtension('pdf');
      }
      setErrorMessage(null);
      setIsSubmitting(false);
    }
  }, [isOpen, docToEdit, defaultProgramId, defaultType, programs]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentProgram = programs.find((p) => p.id === selectedProgramId) || programs[0];

  const handleFileProcess = (file: File) => {
    setErrorMessage(null);
    const ext = detectFileType(file.name, file.type);
    
    // Check extension
    const allowed = ['.pdf', '.doc', '.docx', '.odt', '.rtf', '.txt'];
    const lowerName = file.name.toLowerCase();
    const isAllowed = allowed.some((extStr) => lowerName.endsWith(extStr)) || 
      file.type.includes('pdf') || 
      file.type.includes('word') || 
      file.type.includes('officedocument');

    if (!isAllowed) {
      setErrorMessage('Veuillez sélectionner un document au format PDF (.pdf) ou Word (.doc, .docx).');
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      setErrorMessage('Le fichier sélectionné dépasse la taille limite conseillée de 25 Mo.');
      return;
    }

    setSelectedFile(file);
    setFileName(file.name);
    setFileSize(file.size);
    setFileExtension(ext);

    // Auto-populate title if empty
    if (!title.trim()) {
      const cleanTitle = file.name
        .replace(/\.[^/.]+$/, '')
        .replace(/[_-]+/g, ' ')
        .trim();
      setTitle(cleanTitle);
    }

    // Read file as base64 Data URL
    const reader = new FileReader();
    reader.onload = () => {
      setFileBase64(reader.result as string);
    };
    reader.onerror = () => {
      setErrorMessage('Erreur lors de la lecture du fichier. Veuillez réessayer.');
    };
    reader.readAsDataURL(file);
  };

  const handleJsonUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const text = reader.result as string;
        const imported = await importSingleDocumentFromJson(text, selectedProgramId);
        setTitle(imported.title);
        setDocType(imported.type);
        setDescription(imported.description || '');
        setDueDate(imported.dueDate || '');
        setAuthor(imported.authorOrInstructor || '');
        setFileName(imported.fileName);
        setFileSize(imported.fileSize);
        setFileExtension(imported.fileType);
        if (imported.fileData) setFileBase64(imported.fileData);
        if (imported.maxScore) setMaxScore(String(imported.maxScore));
        if (imported.coefficient) setCoefficient(String(imported.coefficient));
        if (imported.instructions) setInstructions(imported.instructions);
        setErrorMessage(null);
      } catch (err: any) {
        setErrorMessage(err.message || 'Erreur lors de l\'importation du fichier JSON.');
      }
    };
    reader.readAsText(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFileProcess(e.target.files[0]);
    }
  };

  const handleRemoveSelectedFile = () => {
    setSelectedFile(null);
    setFileBase64(null);
    setFileName('');
    setFileSize(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setErrorMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProgramId) {
      setErrorMessage('Veuillez sélectionner un programme de formation.');
      return;
    }
    if (!title.trim()) {
      setErrorMessage('Veuillez renseigner un titre pour le document ou devoir.');
      return;
    }

    setIsSubmitting(true);

    try {
      const parsedMax = parseFloat(maxScore);
      const parsedCoeff = parseFloat(coefficient);

      const docData: Omit<CourseDocument, 'id' | 'uploadedAt'> = {
        programId: selectedProgramId,
        moduleId: selectedModuleId || undefined,
        title: title.trim(),
        type: docType,
        fileType: fileExtension,
        fileName: fileName || `${title.replace(/\s+/g, '_')}.${fileExtension === 'pdf' ? 'pdf' : 'docx'}`,
        fileSize: fileSize || 50000,
        description: description.trim() || undefined,
        dueDate: (docType === 'devoir' || docType === 'exercice' || docType === 'examen') ? dueDate || undefined : undefined,
        authorOrInstructor: author.trim() || currentProgram?.instructorName || undefined,
        fileData: fileBase64 || undefined,
        maxScore: !isNaN(parsedMax) && parsedMax > 0 ? parsedMax : 20,
        coefficient: !isNaN(parsedCoeff) && parsedCoeff > 0 ? parsedCoeff : 1,
        instructions: instructions.trim() || undefined,
      };

      if (isEditing && docToEdit) {
        const updatedDoc: CourseDocument = {
          ...docToEdit,
          ...docData,
        };
        if (onUpdate) {
          onUpdate(selectedProgramId, updatedDoc);
        } else {
          onSave(selectedProgramId, docData);
        }
      } else {
        onSave(selectedProgramId, docData);
      }

      onClose();
    } catch (err) {
      console.error(err);
      setErrorMessage('Une erreur est survenue lors de l\'enregistrement du document.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col p-4 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-800 my-auto animate-in fade-in zoom-in-95 duration-200"
      >
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold">
              {isEditing ? <Edit className="w-5 h-5" /> : <FileUp className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 font-serif">
                {isEditing ? 'Modifier la Fiche de Cours / Devoir' : 'Ajouter un Cours, Devoir ou Examen'}
              </h2>
              <p className="text-xs text-slate-500">
                {isEditing 
                  ? 'Modifiez les informations, barème, consignes et document attaché' 
                  : 'Fiche modifiable avec barème, date limite et téléchargement'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Hidden JSON importer input */}
        <input 
          type="file" 
          ref={jsonInputRef} 
          accept=".json,.ges-doc.json" 
          className="hidden" 
          onChange={handleJsonUpload} 
        />

        {/* Error message */}
        {errorMessage && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 shrink-0">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Quick import banner for JSON fiche */}
        {!isEditing && (
          <div className="mt-4 p-3 rounded-xl bg-indigo-50/70 border border-indigo-200/80 flex items-center justify-between gap-3 text-xs shrink-0">
            <div className="flex items-center gap-2 text-indigo-900">
              <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>Vous possédez un fichier exporté (<strong>.ges-doc.json</strong>) ?</span>
            </div>
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] shrink-0 cursor-pointer shadow-xs"
            >
              Importer la Fiche JSON
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 overflow-y-auto flex-1 min-h-0 pr-1">
          
          {/* Program and Module Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Formation Rattachée *
              </label>
              <select
                value={selectedProgramId}
                onChange={(e) => {
                  setSelectedProgramId(e.target.value);
                  setSelectedModuleId('');
                }}
                className="w-full text-xs rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-800 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                required
              >
                {programs.map((prog) => (
                  <option key={prog.id} value={prog.id}>
                    {prog.code} - {prog.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Module Lié (Optionnel)
              </label>
              <select
                value={selectedModuleId}
                onChange={(e) => setSelectedModuleId(e.target.value)}
                className="w-full text-xs rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-800 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
              >
                <option value="">-- Aucun module particulier (Général) --</option>
                {currentProgram?.modules.map((mod) => (
                  <option key={mod.id} value={mod.id}>
                    Module {mod.order} : {mod.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Document Type Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Nature de la Fiche / Épreuve *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <button
                type="button"
                onClick={() => setDocType('cours')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  docType === 'cours'
                    ? 'border-amber-500 bg-amber-500/10 text-amber-900 font-bold'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <BookOpen className="w-3.5 h-3.5 text-amber-600" />
                  <span>Support / Cours</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">Manuel théorique</div>
              </button>

              <button
                type="button"
                onClick={() => setDocType('devoir')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  docType === 'devoir'
                    ? 'border-rose-500 bg-rose-500/10 text-rose-900 font-bold'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <FileText className="w-3.5 h-3.5 text-rose-600" />
                  <span>Devoir / TD</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">À rendre noté</div>
              </button>

              <button
                type="button"
                onClick={() => setDocType('examen')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  docType === 'examen'
                    ? 'border-purple-500 bg-purple-500/10 text-purple-900 font-bold'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <Award className="w-3.5 h-3.5 text-purple-600" />
                  <span>Examen</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">Épreuve finale</div>
              </button>

              <button
                type="button"
                onClick={() => setDocType('exercice')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  docType === 'exercice'
                    ? 'border-blue-500 bg-blue-500/10 text-blue-900 font-bold'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <Clock className="w-3.5 h-3.5 text-blue-600" />
                  <span>Exercice</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">Pratique & étude</div>
              </button>

              <button
                type="button"
                onClick={() => setDocType('support')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  docType === 'support'
                    ? 'border-emerald-500 bg-emerald-500/10 text-emerald-900 font-bold'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <Paperclip className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Fiche Pratique</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">Aide-mémoire</div>
              </button>
            </div>
          </div>

          {/* Document Title */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Titre de la Fiche ou Épreuve *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Examen Final de Théologie Pratique ou Devoir N°1 sur les Fondements"
              className="w-full text-xs rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-800 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50 font-medium"
              required
            />
          </div>

          {/* Barème & Coeff for homework or exam */}
          {(docType === 'devoir' || docType === 'examen' || docType === 'exercice') && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-amber-50/60 border border-amber-200">
              <div>
                <label className="block text-[11px] font-bold text-amber-900 mb-1">
                  Barème de Notation (Note Max)
                </label>
                <div className="flex items-center gap-1">
                  <span className="text-xs text-amber-800 font-bold">/</span>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={maxScore}
                    onChange={(e) => setMaxScore(e.target.value)}
                    placeholder="20"
                    className="w-full text-xs bg-white border border-amber-300 rounded-lg p-2 font-bold text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-amber-900 mb-1">
                  Coefficient de l'Épreuve
                </label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={coefficient}
                  onChange={(e) => setCoefficient(e.target.value)}
                  placeholder="1"
                  className="w-full text-xs bg-white border border-amber-300 rounded-lg p-2 font-bold text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-amber-900 mb-1">
                  Date Limite de Remise
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full text-xs bg-white border border-amber-300 rounded-lg p-2 font-medium text-slate-800"
                />
              </div>
            </div>
          )}

          {/* Instructions détaillées pour devoirs / examens */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Consignes & Directives de l'Épreuve
            </label>
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Ex: Rédigez une dissertation biblique en 3 parties en vous appuyant sur 5 versets clés..."
              className="w-full text-xs rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-800 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
            />
          </div>

          {/* Drag & Drop Import File Box */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Fichier Joint (PDF ou Word) {isEditing ? '(Conserver ou remplacer)' : '(Optionnel)'}
              </label>
              <div className="text-[11px] text-slate-500">
                Formats acceptés : <strong className="text-slate-700">.pdf, .docx, .doc, .txt</strong>
              </div>
            </div>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileInputChange}
              accept=".pdf,.doc,.docx,.txt,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="hidden"
            />

            {!fileName ? (
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`p-5 border-2 border-dashed rounded-2xl text-center cursor-pointer transition-all ${
                  isDragging
                    ? 'border-amber-500 bg-amber-50/60 scale-[1.01]'
                    : 'border-slate-300 hover:border-amber-400 bg-slate-50/60 hover:bg-slate-50'
                }`}
              >
                <div className="w-10 h-10 rounded-full bg-white shadow-xs border border-slate-200 text-slate-500 flex items-center justify-center mx-auto mb-2">
                  <FileUp className="w-5 h-5 text-amber-600" />
                </div>
                <div className="text-xs font-bold text-slate-800">
                  Glissez-déposez le fichier ici ou <span className="text-amber-600 underline">parcourez votre appareil</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  PDF de cours, devoir Word, fiche mémo (Jusqu'à 25 Mo)
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className="w-9 h-9 rounded-lg bg-amber-500/20 text-amber-800 flex items-center justify-center shrink-0 font-black text-xs uppercase">
                    {fileExtension}
                  </div>
                  <div className="overflow-hidden">
                    <div className="text-xs font-bold text-slate-900 truncate">{fileName}</div>
                    <div className="text-[11px] text-slate-500">
                      {formatFileSize(fileSize)} • Prêt pour consultation et téléchargement
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg cursor-pointer"
                  >
                    Remplacer
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveSelectedFile}
                    className="p-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                    title="Supprimer le fichier"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Description & Instructor */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Résumé ou Remarques
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ex: Fiche de travail pour les apprenants du premier cycle..."
                className="w-full text-xs rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-800 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Enseignant ou Rédacteur
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder={currentProgram?.instructorName || 'Pasteur Enseignant'}
                className="w-full text-xs rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-800 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Annuler
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              {isEditing ? <Save className="w-4 h-4 stroke-[2.5]" /> : <Upload className="w-4 h-4 stroke-[2.5]" />}
              <span>{isSubmitting ? 'Enregistrement...' : isEditing ? 'Mettre à Jour la Fiche' : 'Enregistrer la Fiche'}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
