import React, { useState } from 'react';
import { TrainingProgram, Member, StudentEnrollment, ChurchConfig, CourseDocument, TrainingDocumentType } from '../types';
import { formatDate } from '../lib/formatters';
import { 
  GraduationCap, 
  Plus, 
  Search, 
  UserPlus, 
  BookOpen, 
  Award, 
  CheckCircle2, 
  Clock, 
  MapPin, 
  Calendar, 
  Users, 
  CheckSquare, 
  Square,
  ChevronDown,
  ChevronUp,
  Trash2,
  Download,
  FileText,
  Sparkles,
  ExternalLink,
  FileUp,
  FolderDown,
  Eye,
  Paperclip,
  Layers,
  FileCheck,
  AlertCircle,
  Edit,
  Upload,
  Calculator,
  Share2,
  Check,
  X,
  Lock,
  Tag
} from 'lucide-react';
import { CourseReaderModal } from './CourseReaderModal';
import { AddCourseDocumentModal } from './AddCourseDocumentModal';
import { DocumentViewerModal } from './DocumentViewerModal';
import { GradeStudentModal } from './GradeStudentModal';
import { StudentTranscriptModal } from './StudentTranscriptModal';
import { ManageAllCategoriesModal } from './ManageAllCategoriesModal';
import { GroupedActionMenu } from './GroupedActionMenu';
import { StorageService } from '../services/storage';
import { useTranslation } from '../lib/i18n';
import { downloadCourseDocument, formatFileSize, exportSingleDocumentFile } from '../services/documentStorage';
import { exportFullProgramToText, generatePrintableHtmlCourse, downloadTextFile } from '../lib/courseExporter';

interface TrainingViewProps {
  trainings: TrainingProgram[];
  members: Member[];
  config: ChurchConfig;
  onAddProgram: () => void;
  onEditProgram?: (program: TrainingProgram) => void;
  onDeleteProgram: (id: string) => void;
  onUpdateProgram: (program: TrainingProgram) => void;
  onEnrollStudent: (program: TrainingProgram) => void;
  onViewCertificate: (member: Member, program: TrainingProgram, enrollment: StudentEnrollment) => void;
  onOpenExport?: () => void;
  onOpenImport?: () => void;
  onSaveConfig?: (config: ChurchConfig) => void;
  canManageTrainings?: boolean;
}

export const TrainingView: React.FC<TrainingViewProps> = ({
  trainings,
  members,
  config,
  onAddProgram,
  onEditProgram,
  onDeleteProgram,
  onUpdateProgram,
  onEnrollStudent,
  onViewCertificate,
  onOpenExport,
  onOpenImport,
  onSaveConfig,
  canManageTrainings = true,
}) => {
  const { t } = useTranslation();
  // Navigation & View Mode
  const [activeViewTab, setActiveViewTab] = useState<'programs' | 'documents' | 'certificates'>('programs');

  // Filter state for certificates tab
  const [certSearchTerm, setCertSearchTerm] = useState('');
  const [certFilterStatus, setCertFilterStatus] = useState<string>('all');
  const [certFilterProgram, setCertFilterProgram] = useState<string>('all');

  // Quick generator selector state
  const [quickCertMemberId, setQuickCertMemberId] = useState<string>('');
  const [quickCertProgramId, setQuickCertProgramId] = useState<string>('');

  // Filter state for programs
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [expandedProgramId, setExpandedProgramId] = useState<string | null>(
    trainings.length > 0 ? trainings[0].id : null
  );
  const [editingCodeProgramId, setEditingCodeProgramId] = useState<string | null>(null);
  const [editingCodeValue, setEditingCodeValue] = useState<string>('');
  const [codeRenameError, setCodeRenameError] = useState<string>('');

  // Filter state for documents tab
  const [docSearchTerm, setDocSearchTerm] = useState('');
  const [docFilterType, setDocFilterType] = useState<string>('all');
  const [docFilterProgram, setDocFilterProgram] = useState<string>('all');

  // Reader & Study Modal state
  const [selectedProgramForReading, setSelectedProgramForReading] = useState<TrainingProgram | null>(null);
  const [initialModuleIdForReading, setInitialModuleIdForReading] = useState<string | undefined>(undefined);
  const [downloadNotification, setDownloadNotification] = useState<string | null>(null);

  // Document Import Modal state
  const [isAddDocModalOpen, setIsAddDocModalOpen] = useState<boolean>(false);
  const [docToEdit, setDocToEdit] = useState<CourseDocument | null>(null);
  const [modalTargetProgramId, setModalTargetProgramId] = useState<string | undefined>(undefined);
  const [modalDefaultDocType, setModalDefaultDocType] = useState<TrainingDocumentType>('cours');

  // Document Viewer state
  const [selectedDocForViewer, setSelectedDocForViewer] = useState<CourseDocument | null>(null);
  const [selectedDocProgram, setSelectedDocProgram] = useState<TrainingProgram | null>(null);

  // Student Grading & Transcript state
  const [gradingTarget, setGradingTarget] = useState<{ member: Member; program: TrainingProgram; enrollment: StudentEnrollment } | null>(null);
  const [transcriptTarget, setTranscriptTarget] = useState<{ member: Member; program: TrainingProgram; enrollment: StudentEnrollment } | null>(null);

  // Category Manager Modal state
  const [isCategoriesModalOpen, setIsCategoriesModalOpen] = useState<boolean>(false);

  // In-app confirmation state (replaces window.confirm)
  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  const showToast = (msg: string) => {
    setDownloadNotification(msg);
    setTimeout(() => setDownloadNotification(null), 4000);
  };

  // Count all documents across all programs
  const allDocumentsCount = trainings.reduce((acc, p) => acc + (p.documents?.length || 0), 0);

  // Flat list of all student enrollments across all programs
  const allEnrollmentsList = React.useMemo(() => {
    const list: {
      program: TrainingProgram;
      enrollment: StudentEnrollment;
      member: Member;
    }[] = [];
    trainings.forEach((prog) => {
      (prog.enrollments || []).forEach((enr) => {
        const m = members.find((mem) => mem.id === enr.memberId);
        if (m) {
          list.push({ program: prog, enrollment: enr, member: m });
        }
      });
    });
    return list;
  }, [trainings, members]);

  const filteredCertEnrollments = React.useMemo(() => {
    return allEnrollmentsList.filter((item) => {
      const matchSearch =
        item.member.firstName.toLowerCase().includes(certSearchTerm.toLowerCase()) ||
        item.member.lastName.toLowerCase().includes(certSearchTerm.toLowerCase()) ||
        item.member.matricule.toLowerCase().includes(certSearchTerm.toLowerCase()) ||
        item.program.title.toLowerCase().includes(certSearchTerm.toLowerCase());
      const matchStatus =
        certFilterStatus === 'all' ||
        (certFilterStatus === 'certified' && item.enrollment.status === 'certifié') ||
        (certFilterStatus === 'pending' && item.enrollment.status !== 'certifié');
      const matchProgram =
        certFilterProgram === 'all' || item.program.id === certFilterProgram;
      return matchSearch && matchStatus && matchProgram;
    });
  }, [allEnrollmentsList, certSearchTerm, certFilterStatus, certFilterProgram]);

  const certifiedCount = allEnrollmentsList.filter((i) => i.enrollment.status === 'certifié').length;

  const handleQuickGenerateCertificate = () => {
    if (!quickCertMemberId || !quickCertProgramId) {
      showToast('Veuillez sélectionner un fidèle et un programme de formation.');
      return;
    }
    const targetMember = members.find((m) => m.id === quickCertMemberId);
    const targetProgram = trainings.find((t) => t.id === quickCertProgramId);
    if (!targetMember || !targetProgram) return;

    const existingEnrollment = targetProgram.enrollments.find((e) => e.memberId === targetMember.id);
    const effectiveEnrollment: StudentEnrollment = existingEnrollment || {
      memberId: targetMember.id,
      enrolledAt: new Date().toISOString().slice(0, 10),
      status: 'certifié',
      completedModules: targetProgram.modules.map((m) => m.id),
      attendanceRate: 100,
      grade: 'Très Bien',
      averageScore: 18,
      certificationDate: new Date().toISOString().slice(0, 10),
    };

    onViewCertificate(targetMember, targetProgram, effectiveEnrollment);
  };

  // Document Import Handlers
  const handleOpenAddDoc = (programId?: string, defaultType: TrainingDocumentType = 'cours') => {
    setDocToEdit(null);
    setModalTargetProgramId(programId || (trainings.length > 0 ? trainings[0].id : undefined));
    setModalDefaultDocType(defaultType);
    setIsAddDocModalOpen(true);
  };

  const handleEditDocument = (doc: CourseDocument, programId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setDocToEdit(doc);
    setModalTargetProgramId(programId);
    setModalDefaultDocType(doc.type);
    setIsAddDocModalOpen(true);
  };

  const handleUpdateDocument = (programId: string, updatedDoc: CourseDocument) => {
    try {
      StorageService.updateDocumentInProgram(programId, updatedDoc);
      const updatedList = StorageService.getTrainings();
      const updatedProg = updatedList.find((t) => t.id === programId);
      if (updatedProg) {
        onUpdateProgram(updatedProg);
      }
      setDownloadNotification(`Fiche "${updatedDoc.title}" mise à jour avec succès !`);
      setTimeout(() => setDownloadNotification(null), 4000);
      setDocToEdit(null);
    } catch (err) {
      console.error(err);
      showToast('Erreur lors de la mise à jour du document.');
    }
  };

  const handleExportSingleDoc = async (doc: CourseDocument, programTitle: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      await exportSingleDocumentFile(doc, programTitle);
      setDownloadNotification(`Fiche "${doc.title}" exportée en format unique (.ges-doc.json) !`);
      setTimeout(() => setDownloadNotification(null), 4000);
    } catch (err) {
      console.error(err);
      showToast('Erreur lors de l\'exportation de la fiche.');
    }
  };

  const handleSaveEnrollmentGrades = (programId: string, updatedEnrollment: StudentEnrollment) => {
    try {
      StorageService.updateStudentEnrollment(programId, updatedEnrollment);
      const updatedList = StorageService.getTrainings();
      const updatedProg = updatedList.find((t) => t.id === programId);
      if (updatedProg) {
        onUpdateProgram(updatedProg);
      }
      setDownloadNotification('Notes, barème et mention enregistrés avec succès !');
      setTimeout(() => setDownloadNotification(null), 4000);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveDocument = (programId: string, docData: Omit<CourseDocument, 'id' | 'uploadedAt'>) => {
    try {
      const newDoc = StorageService.addDocumentToProgram(programId, docData);
      const updatedList = StorageService.getTrainings();
      const updatedProg = updatedList.find((t) => t.id === programId);
      if (updatedProg) {
        onUpdateProgram(updatedProg);
      }
      setDownloadNotification(`Document "${newDoc.title}" (${newDoc.fileType.toUpperCase()}) importé avec succès !`);
      setTimeout(() => setDownloadNotification(null), 4000);
    } catch (err) {
      console.error(err);
      showToast('Erreur lors de l\'enregistrement du document.');
    }
  };

  const handleDeleteDocument = (programId: string, docId: string, docTitle: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setPendingConfirm({
      title: 'Supprimer le document',
      message: `Confirmez-vous la suppression du document « ${docTitle} » ?`,
      confirmLabel: 'Supprimer',
      onConfirm: () => {
        StorageService.deleteDocumentFromProgram(programId, docId);
        const updatedList = StorageService.getTrainings();
        const updatedProg = updatedList.find((t) => t.id === programId);
        if (updatedProg) {
          onUpdateProgram(updatedProg);
        }
        showToast('Document supprimé avec succès.');
      },
    });
  };

  const handleDownloadDoc = async (doc: CourseDocument, programTitle: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      await downloadCourseDocument(doc, programTitle);
      setDownloadNotification(`Téléchargement de "${doc.fileName}" démarré !`);
      setTimeout(() => setDownloadNotification(null), 4000);
    } catch (err) {
      console.error('Download error:', err);
      showToast('Erreur lors du téléchargement du fichier.');
    }
  };

  const handlePreviewDoc = (doc: CourseDocument, program: TrainingProgram, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedDocForViewer(doc);
    setSelectedDocProgram(program);
  };

  // Filter programs
  const filteredTrainings = trainings.filter((t) => {
    const matchSearch =
      t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.instructorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.description.toLowerCase().includes(searchTerm.toLowerCase());

    const matchCat = selectedCategory === 'all' || t.category === selectedCategory;
    const matchStatus = selectedStatus === 'all' || t.status === selectedStatus;

    return matchSearch && matchCat && matchStatus;
  });

  // Filter flattened documents list
  const allDocumentsList: Array<{ doc: CourseDocument; program: TrainingProgram }> = [];
  trainings.forEach((prog) => {
    (prog.documents || []).forEach((doc) => {
      allDocumentsList.push({ doc, program: prog });
    });
  });

  const filteredDocuments = allDocumentsList.filter(({ doc, program }) => {
    const matchSearch =
      doc.title.toLowerCase().includes(docSearchTerm.toLowerCase()) ||
      doc.fileName.toLowerCase().includes(docSearchTerm.toLowerCase()) ||
      program.title.toLowerCase().includes(docSearchTerm.toLowerCase()) ||
      program.code.toLowerCase().includes(docSearchTerm.toLowerCase());

    const matchType = docFilterType === 'all' || doc.type === docFilterType;
    const matchProg = docFilterProgram === 'all' || program.id === docFilterProgram;

    return matchSearch && matchType && matchProg;
  });

  // Toggle module completion for a student
  const handleToggleModule = (
    program: TrainingProgram,
    enrollmentIndex: number,
    moduleId: string
  ) => {
    const updatedEnrollments = [...program.enrollments];
    const enrollment = { ...updatedEnrollments[enrollmentIndex] };
    const currentCompleted = [...enrollment.completedModules];

    const exists = currentCompleted.includes(moduleId);
    if (exists) {
      enrollment.completedModules = currentCompleted.filter((id) => id !== moduleId);
      enrollment.status = 'en_cours';
    } else {
      enrollment.completedModules = [...currentCompleted, moduleId];
      if (enrollment.completedModules.length === program.modules.length) {
        enrollment.status = 'certifié';
        enrollment.certificationDate = new Date().toISOString().split('T')[0];
        enrollment.grade = 'Très Bien';
      }
    }

    updatedEnrollments[enrollmentIndex] = enrollment;
    onUpdateProgram({ ...program, enrollments: updatedEnrollments });
  };

  // Toggle student certification manually
  const handleToggleCertify = (
    program: TrainingProgram,
    enrollmentIndex: number
  ) => {
    const updatedEnrollments = [...program.enrollments];
    const enrollment = { ...updatedEnrollments[enrollmentIndex] };

    if (enrollment.status === 'certifié') {
      enrollment.status = 'en_cours';
      enrollment.certificationDate = undefined;
    } else {
      enrollment.status = 'certifié';
      enrollment.certificationDate = new Date().toISOString().split('T')[0];
      enrollment.completedModules = program.modules.map((m) => m.id);
      enrollment.grade = enrollment.grade || 'Excellent';
    }

    updatedEnrollments[enrollmentIndex] = enrollment;
    onUpdateProgram({ ...program, enrollments: updatedEnrollments });
  };

  // Remove enrollment
  const handleRemoveEnrollment = (
    program: TrainingProgram,
    enrollmentIndex: number
  ) => {
    setPendingConfirm({
      title: 'Désinscrire l’apprenant',
      message: 'Confirmez-vous la désinscription de cet apprenant de ce cursus ?',
      confirmLabel: 'Désinscrire',
      onConfirm: () => {
        const updatedEnrollments = program.enrollments.filter((_, i) => i !== enrollmentIndex);
        onUpdateProgram({ ...program, enrollments: updatedEnrollments });
        showToast('Apprenant désinscrit du cursus.');
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-serif text-slate-900 flex items-center gap-2.5">
            <GraduationCap className="w-6 h-6 text-amber-600" />
            {t('training_title')}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('training_desc')}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <GroupedActionMenu
            buttonId="training-toolbar-menu-btn"
            label="Outils & Données"
            icon={<Layers className="w-4 h-4 text-amber-600 dark:text-amber-400" />}
            sections={[
              {
                title: 'Cours, Documents & Diplômes',
                items: [
                  {
                    id: 'training-import-doc',
                    label: t('upload_doc'),
                    description: 'Supports PDF, devoirs Word et fiches mémo',
                    icon: <FileUp className="w-4 h-4 text-amber-600" />,
                    onClick: () => handleOpenAddDoc(),
                    hidden: !canManageTrainings,
                  },
                  {
                    id: 'training-open-docs-tab',
                    label: 'Bibliothèque Cours & Devoirs',
                    description: `${allDocumentsCount} document(s) disponible(s)`,
                    icon: <FolderDown className="w-4 h-4 text-blue-600" />,
                    badge: allDocumentsCount,
                    active: activeViewTab === 'documents',
                    onClick: () => setActiveViewTab('documents'),
                  },
                  {
                    id: 'training-open-certs-tab',
                    label: 'Attestations & Diplômes',
                    description: 'Éditeur A4 officiel, sceau et relevés',
                    icon: <Award className="w-4 h-4 text-amber-600" />,
                    badge: certifiedCount > 0 ? certifiedCount : undefined,
                    active: activeViewTab === 'certificates',
                    onClick: () => setActiveViewTab('certificates'),
                  },
                  {
                    id: 'training-manage-categories',
                    label: 'Catégories de Formation',
                    description: 'Personnaliser les pôles de formation',
                    icon: <Tag className="w-4 h-4 text-indigo-600" />,
                    onClick: () => setIsCategoriesModalOpen(true),
                    hidden: !canManageTrainings || !onSaveConfig,
                  },
                ],
              },
              {
                title: 'Import / Export',
                items: [
                  {
                    id: 'training-import-universal',
                    label: t('import'),
                    description: 'Importer des cours, modules ou inscriptions',
                    icon: <Upload className="w-4 h-4 text-emerald-600" />,
                    onClick: () => onOpenImport?.(),
                    hidden: !canManageTrainings || !onOpenImport,
                  },
                  {
                    id: 'training-export-universal',
                    label: onOpenExport ? t('export') : `${t('export')} JSON`,
                    description: onOpenExport
                      ? 'Exporter en Excel, Word, PDF ou JSON'
                      : 'Sauvegarde JSON des cursus',
                    icon: <Download className="w-4 h-4 text-amber-600" />,
                    onClick: () => {
                      if (onOpenExport) {
                        onOpenExport();
                      } else {
                        const dataStr =
                          'data:text/json;charset=utf-8,' +
                          encodeURIComponent(JSON.stringify(trainings, null, 2));
                        const downloadAnchor = document.createElement('a');
                        downloadAnchor.setAttribute('href', dataStr);
                        downloadAnchor.setAttribute(
                          'download',
                          `formations_ges_epro_${new Date().toISOString().slice(0, 10)}.json`
                        );
                        document.body.appendChild(downloadAnchor);
                        downloadAnchor.click();
                        downloadAnchor.remove();
                      }
                    },
                  },
                ],
              },
            ]}
          />

          {canManageTrainings ? (
            <button
              id="training-view-add-btn"
              type="button"
              onClick={onAddProgram}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>{t('new_program')}</span>
            </button>
          ) : (
            <span className="px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>Consultation seule</span>
            </span>
          )}
        </div>
      </div>

      {/* Main View Mode Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-1 flex-wrap">
        <button
          onClick={() => setActiveViewTab('programs')}
          className={`px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer ${
            activeViewTab === 'programs'
              ? 'bg-amber-500 text-slate-950 shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>Cursus & Formations ({trainings.length})</span>
        </button>

        <button
          onClick={() => setActiveViewTab('documents')}
          className={`px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer ${
            activeViewTab === 'documents'
              ? 'bg-amber-500 text-slate-950 shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <FolderDown className="w-4 h-4" />
          <span>Bibliothèque Cours & Devoirs PDF/Word ({allDocumentsCount})</span>
        </button>

        <button
          id="training-tab-certificates-btn"
          onClick={() => setActiveViewTab('certificates')}
          className={`px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer ${
            activeViewTab === 'certificates'
              ? 'bg-amber-500 text-slate-950 shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Award className="w-4 h-4 text-amber-700" />
          <span>🎓 Attestations & Diplômes Officiels</span>
        </button>
      </div>

      {/* VIEW TAB 1: Programs & Cursus */}
      {activeViewTab === 'programs' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Chercher programme, code, formateur..."
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                />
              </div>

              <div>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full py-2 px-3 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                >
                  <option value="all">Toutes les Catégories</option>
                  <option value="Délivrance & Guérison">Délivrance & Guérison</option>
                  <option value="Fondements de la Foi">Fondements de la Foi</option>
                  <option value="Discipulat">Discipulat</option>
                  <option value="Leadership & Ministère">Leadership & Ministère</option>
                  <option value="Ouvriers de l'Église">Ouvriers de l'Église</option>
                </select>
              </div>

              <div>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="w-full py-2 px-3 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                >
                  <option value="all">Tous les Statuts</option>
                  <option value="en_cours">En Cours</option>
                  <option value="planifié">Planifié</option>
                  <option value="terminé">Terminé</option>
                </select>
              </div>
            </div>
          </div>

          {/* Programs List */}
          <div className="space-y-4">
            {filteredTrainings.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
                <GraduationCap className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-slate-800">Aucun programme trouvé</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Créez un nouveau cursus de formation biblique pour édifier les fidèles de l'église GES-E-PRO.
                </p>
              </div>
            ) : (
              filteredTrainings.map((program) => {
                const isExpanded = expandedProgramId === program.id;
                const certifiedCount = program.enrollments.filter((e) => e.status === 'certifié').length;
                const programDocs = program.documents || [];

                return (
                  <div
                    key={program.id}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs transition-all"
                  >
                    {/* Header Row */}
                    <div
                      onClick={() => setExpandedProgramId(isExpanded ? null : program.id)}
                      className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {canManageTrainings && editingCodeProgramId === program.id ? (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                const nextCode = editingCodeValue.trim().toUpperCase().replace(/\s+/g, '-');
                                if (!nextCode) {
                                  setCodeRenameError('Code requis');
                                  return;
                                }
                                const duplicate = trainings.find(
                                  (t) => t.id !== program.id && (t.code || '').trim().toUpperCase() === nextCode
                                );
                                if (duplicate) {
                                  setCodeRenameError(`Déjà utilisé (${duplicate.title})`);
                                  return;
                                }
                                onUpdateProgram({ ...program, code: nextCode });
                                setEditingCodeProgramId(null);
                                setCodeRenameError('');
                              }}
                              onClick={(e) => e.stopPropagation()}
                              onMouseDown={(e) => e.stopPropagation()}
                              className="inline-flex flex-wrap items-center gap-1.5 bg-amber-50 border border-amber-400 rounded-lg px-2 py-1 shadow-xs"
                            >
                              <input
                                type="text"
                                autoFocus
                                value={editingCodeValue}
                                onChange={(e) => {
                                  setEditingCodeValue(e.target.value);
                                  if (codeRenameError) setCodeRenameError('');
                                }}
                                onKeyDown={(e) => {
                                  e.stopPropagation();
                                  if (e.key === 'Escape') {
                                    e.preventDefault();
                                    setEditingCodeProgramId(null);
                                    setCodeRenameError('');
                                  }
                                }}
                                placeholder="Ex: GES-DELIV-101"
                                className="w-40 px-2 py-1 text-xs font-mono font-bold uppercase bg-white text-slate-900 border border-amber-400 rounded focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                              />
                              <button
                                type="submit"
                                title="Valider le nouveau code"
                                className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Valider</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingCodeProgramId(null);
                                  setCodeRenameError('');
                                }}
                                title="Annuler"
                                className="p-1 rounded bg-slate-200 hover:bg-slate-300 text-slate-700 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                              {codeRenameError && (
                                <span className="text-[10px] font-semibold text-rose-600 px-1">
                                  {codeRenameError}
                                </span>
                              )}
                            </form>
                          ) : canManageTrainings ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingCodeProgramId(program.id);
                                setEditingCodeValue(program.code || '');
                                setCodeRenameError('');
                              }}
                              title="Cliquez pour renommer le code de cette formation (ex : GES-DELIV-101)"
                              className="inline-flex items-center gap-1.5 text-xs font-mono font-bold px-2.5 py-0.5 rounded-md bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 hover:border-amber-400 cursor-pointer transition-colors"
                            >
                              <span>{program.code}</span>
                              <Edit className="w-3 h-3 text-amber-800" />
                            </button>
                          ) : (
                            <span className="inline-flex items-center text-xs font-mono font-bold px-2.5 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300">
                              {program.code}
                            </span>
                          )}
                          <span className="text-xs px-2.5 py-0.5 rounded-full font-medium bg-slate-100 text-slate-700">
                            {program.category}
                          </span>
                          <span className="text-xs px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 font-medium">
                            {program.level}
                          </span>
                          <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                            program.status === 'en_cours'
                              ? 'bg-emerald-100 text-emerald-800'
                              : program.status === 'planifié'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}>
                            {program.status === 'en_cours' ? '● En cours' : program.status === 'planifié' ? 'Planifié' : 'Terminé'}
                          </span>
                        </div>

                        <h3 className="text-lg font-bold font-serif text-slate-900">
                          {program.title}
                        </h3>

                        <p className="text-xs text-slate-500 max-w-3xl line-clamp-2">
                          {program.description}
                        </p>
                      </div>

                      {/* Summary & Grouped Action Buttons */}
                      <div className="flex items-center gap-2.5 text-xs shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100 flex-wrap sm:flex-nowrap">
                        {/* Primary Read / Study Course Button */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedProgramForReading(program);
                            setInitialModuleIdForReading(undefined);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
                          title="Ouvrir le cours et lire les leçons"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Lire le Cours</span>
                        </button>

                        {/* Grouped Program Actions Dropdown */}
                        <GroupedActionMenu
                          label="Actions"
                          size="sm"
                          triggerVariant="compact"
                          stopPropagation={true}
                          menuWidthClass="w-64"
                          sections={[
                            {
                              title: 'Gestion du Cursus',
                              items: [
                                {
                                  id: `edit-prog-${program.id}`,
                                  label: 'Modifier ce programme',
                                  description: 'Titre, dates, niveau et modules',
                                  icon: <Edit className="w-4 h-4 text-amber-600" />,
                                  onClick: () => onEditProgram?.(program),
                                  hidden: !canManageTrainings || !onEditProgram,
                                },
                                {
                                  id: `enroll-${program.id}`,
                                  label: 'Inscrire un membre',
                                  description: 'Ajouter un fidèle à cette promotion',
                                  icon: <UserPlus className="w-4 h-4 text-indigo-600" />,
                                  onClick: () => onEnrollStudent(program),
                                  hidden: !canManageTrainings,
                                },
                                {
                                  id: `add-doc-${program.id}`,
                                  label: 'Importer PDF / Word',
                                  description: 'Ajouter un support ou un devoir',
                                  icon: <FileUp className="w-4 h-4 text-slate-700 dark:text-slate-300" />,
                                  onClick: () => handleOpenAddDoc(program.id),
                                  hidden: !canManageTrainings,
                                },
                              ],
                            },
                            {
                              title: 'Supports & Téléchargements',
                              items: [
                                {
                                  id: `syllabus-${program.id}`,
                                  label: 'Télécharger Syllabus (.txt)',
                                  icon: <Download className="w-4 h-4 text-slate-600" />,
                                  onClick: () => {
                                    const text = exportFullProgramToText(program, config);
                                    downloadTextFile(`GES-E-PRO-${program.code}-SYLLABUS.txt`, text);
                                    showToast(`Manuel du cours "${program.title}" téléchargé (.txt) !`);
                                  },
                                },
                                {
                                  id: `html-${program.id}`,
                                  label: 'Livret Complet (.html)',
                                  icon: <FileText className="w-4 h-4 text-blue-600" />,
                                  onClick: () => {
                                    const html = generatePrintableHtmlCourse(program, config);
                                    downloadTextFile(
                                      `GES-E-PRO-${program.code}-MANUEL.html`,
                                      html,
                                      'text/html;charset=utf-8'
                                    );
                                    showToast(`Livre complet du cours "${program.title}" téléchargé (.html) !`);
                                  },
                                },
                              ],
                            },
                            {
                              items: [
                                {
                                  id: `delete-prog-${program.id}`,
                                  label: 'Supprimer ce programme',
                                  icon: <Trash2 className="w-4 h-4" />,
                                  tone: 'danger',
                                  hidden: !canManageTrainings,
                                  onClick: () =>
                                    setPendingConfirm({
                                      title: 'Supprimer le programme',
                                      message: `Supprimer le cursus « ${program.title} » et toutes ses inscriptions ?`,
                                      confirmLabel: 'Supprimer',
                                      onConfirm: () => onDeleteProgram(program.id),
                                    }),
                                },
                              ],
                            },
                          ]}
                        />

                        <div className="h-6 w-px bg-slate-200 hidden sm:block" />

                        <div className="text-right">
                          <div className="font-bold text-slate-900">
                            {program.enrollments.length} {program.enrollments.length > 1 ? 'Inscrits' : 'Inscrit'}
                            {program.maxCapacity && ` / ${program.maxCapacity}`}
                          </div>
                          <div className="text-[11px] text-emerald-700 font-semibold flex items-center justify-end gap-1">
                            <Award className="w-3.5 h-3.5" />
                            {certifiedCount} certifiés
                          </div>
                        </div>

                        <div className="p-1.5 rounded-lg bg-slate-100 text-slate-600">
                          {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                        </div>
                      </div>
                    </div>

                    {/* Expanded Details Section */}
                    {isExpanded && (
                      <div className="p-6 border-t border-slate-200 bg-slate-50/50 space-y-6 animate-in fade-in duration-200">
                        {/* Meta info strip */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-white border border-slate-200 text-xs text-slate-700">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-amber-600" />
                            <div>
                              <span className="text-slate-400 block text-[10px]">Période :</span>
                              <span className="font-medium">
                                {formatDate(program.startDate)} au {formatDate(program.endDate)}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-blue-600" />
                            <div>
                              <span className="text-slate-400 block text-[10px]">Horaires :</span>
                              <span className="font-medium">{program.schedule}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-emerald-600" />
                            <div>
                              <span className="text-slate-400 block text-[10px]">Lieu & Formateur :</span>
                              <span className="font-medium">{program.location} • {program.instructorName}</span>
                            </div>
                          </div>
                        </div>

                        {/* SECTION: Documents, Cours & Devoirs (PDF / Word) */}
                        <div className="space-y-3 bg-white p-5 rounded-2xl border border-slate-200">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                                <FolderDown className="w-4 h-4 text-amber-600" />
                                Cours & Devoirs Téléchargeables (PDF / Word) ({programDocs.length})
                              </h4>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                Manuels officiels, polycopiés PDF et devoirs à rendre sous format Word (.docx)
                              </p>
                            </div>

                            {canManageTrainings && (
                              <button
                                onClick={() => handleOpenAddDoc(program.id)}
                                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs self-start sm:self-auto cursor-pointer"
                              >
                                <FileUp className="w-3.5 h-3.5" />
                                <span>+ Importer un fichier</span>
                              </button>
                            )}
                          </div>

                          {programDocs.length === 0 ? (
                            <div className="p-6 text-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-500">
                              <p>Aucun document ou devoir rattaché à ce cursus pour l'instant.</p>
                              {canManageTrainings && (
                                <button
                                  onClick={() => handleOpenAddDoc(program.id)}
                                  className="mt-2 text-xs text-amber-700 hover:text-amber-800 font-bold underline cursor-pointer"
                                >
                                  Cliquez ici pour importer un cours PDF ou devoir Word
                                </button>
                              )}
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {programDocs.map((doc) => {
                                const isHomework = doc.type === 'devoir' || doc.type === 'exercice' || doc.type === 'examen';

                                return (
                                  <div
                                    key={doc.id}
                                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-amber-400 transition-all flex flex-col justify-between gap-2.5 shadow-2xs"
                                  >
                                    <div className="space-y-1.5">
                                      <div className="flex items-start justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                          <span
                                            className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-[10px] uppercase shrink-0 ${
                                              doc.fileType === 'pdf'
                                                ? 'bg-rose-100 text-rose-700 border border-rose-200'
                                                : 'bg-blue-100 text-blue-700 border border-blue-200'
                                            }`}
                                          >
                                            {doc.fileType}
                                          </span>
                                          <span
                                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                                              isHomework
                                                ? 'bg-amber-100 text-amber-900 border border-amber-200'
                                                : 'bg-blue-100 text-blue-900 border border-blue-200'
                                            }`}
                                          >
                                            {doc.type === 'devoir' ? 'Devoir à Rendre' : doc.type === 'examen' ? 'Examen Final' : 'Support de Cours'}
                                          </span>
                                        </div>

                                        <span className="text-[10px] font-mono text-slate-400">
                                          {formatFileSize(doc.fileSize)}
                                        </span>
                                      </div>

                                      <h5 className="text-xs font-bold text-slate-900 leading-snug">
                                        {doc.title}
                                      </h5>

                                      <p className="text-[11px] text-slate-500 font-mono truncate">
                                        {doc.fileName}
                                      </p>

                                      {doc.description && (
                                        <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed bg-white p-2 rounded-lg border border-slate-100">
                                          {doc.description}
                                        </p>
                                      )}

                                      {doc.dueDate && (
                                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200/80">
                                          <Calendar className="w-3.5 h-3.5" />
                                          <span>À rendre avant le : {doc.dueDate}</span>
                                        </div>
                                      )}
                                    </div>

                                    {/* Action Buttons */}
                                    <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
                                      <GroupedActionMenu
                                        label="Options"
                                        size="sm"
                                        triggerVariant="compact"
                                        placement="top-left"
                                        stopPropagation={true}
                                        menuWidthClass="w-56"
                                        sections={[
                                          {
                                            items: [
                                              {
                                                id: `preview-${doc.id}`,
                                                label: 'Aperçu du document',
                                                icon: <Eye className="w-4 h-4 text-slate-600" />,
                                                onClick: () => handlePreviewDoc(doc, program),
                                              },
                                              {
                                                id: `edit-doc-${doc.id}`,
                                                label: 'Modifier cette fiche',
                                                icon: <Edit className="w-4 h-4 text-amber-600" />,
                                                onClick: () => handleEditDocument(doc, program.id),
                                                hidden: !canManageTrainings,
                                              },
                                              {
                                                id: `export-doc-${doc.id}`,
                                                label: 'Exporter (.ges-doc.json)',
                                                icon: <Share2 className="w-4 h-4 text-blue-600" />,
                                                onClick: () => handleExportSingleDoc(doc, program.title),
                                              },
                                              {
                                                id: `del-doc-${doc.id}`,
                                                label: 'Supprimer',
                                                icon: <Trash2 className="w-4 h-4" />,
                                                tone: 'danger',
                                                onClick: () => handleDeleteDocument(program.id, doc.id, doc.title),
                                                hidden: !canManageTrainings,
                                              },
                                            ],
                                          },
                                        ]}
                                      />

                                      <button
                                        type="button"
                                        onClick={(e) => handleDownloadDoc(doc, program.title, e)}
                                        className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors shadow-2xs whitespace-nowrap shrink-0 cursor-pointer"
                                      >
                                        <Download className="w-3.5 h-3.5" />
                                        <span>Télécharger ({doc.fileType.toUpperCase()})</span>
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Modules & Leçons Outline */}
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                              <BookOpen className="w-4 h-4 text-amber-600" />
                              Modules d'Enseignement & Fiches de Cours ({program.modules.length})
                            </h4>

                            <GroupedActionMenu
                              label="Exporter le Cours"
                              size="sm"
                              triggerVariant="compact"
                              menuWidthClass="w-60"
                              icon={<Download className="w-3.5 h-3.5 text-amber-600" />}
                              sections={[
                                {
                                  items: [
                                    {
                                      id: `mod-txt-${program.id}`,
                                      label: 'Manuel complet (.txt)',
                                      description: 'Format texte universel',
                                      icon: <Download className="w-4 h-4 text-amber-600" />,
                                      onClick: () => {
                                        const text = exportFullProgramToText(program, config);
                                        downloadTextFile(`GES-E-PRO-${program.code}-SYLLABUS.txt`, text);
                                        showToast(`Manuel du cours "${program.title}" téléchargé (.txt) !`);
                                      },
                                    },
                                    {
                                      id: `mod-html-${program.id}`,
                                      label: 'Livret Complet (.html)',
                                      description: 'Format imprimable HTML / PDF',
                                      icon: <FileText className="w-4 h-4 text-blue-600" />,
                                      onClick: () => {
                                        const html = generatePrintableHtmlCourse(program, config);
                                        downloadTextFile(
                                          `GES-E-PRO-${program.code}-MANUEL.html`,
                                          html,
                                          'text/html;charset=utf-8'
                                        );
                                        showToast(`Livre complet du cours "${program.title}" téléchargé (.html) !`);
                                      },
                                    },
                                  ],
                                },
                              ]}
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {program.modules.map((m) => (
                              <div
                                key={m.id}
                                onClick={() => {
                                  setSelectedProgramForReading(program);
                                  setInitialModuleIdForReading(m.id);
                                }}
                                className="p-3.5 bg-white rounded-xl border border-slate-200 hover:border-amber-400 hover:shadow-xs text-xs space-y-1.5 cursor-pointer group transition-all"
                                title="Cliquer pour ouvrir et lire les leçons de ce module"
                              >
                                <div className="flex items-center justify-between font-bold text-slate-800">
                                  <span className="truncate max-w-[220px] group-hover:text-amber-700 transition-colors">
                                    {m.order}. {m.title}
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[10px] font-mono font-medium text-amber-800 bg-amber-50 px-2 py-0.5 rounded">
                                      {m.durationHours}h
                                    </span>
                                    <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-amber-600 transition-colors" />
                                  </div>
                                </div>
                                <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2">
                                  {m.description}
                                </p>
                                <div className="pt-1 flex items-center justify-between text-[11px] text-amber-800 font-semibold">
                                  <span>{m.lessons?.length || 1} leçon(s) disponible(s)</span>
                                  <span className="underline decoration-amber-300 group-hover:decoration-amber-600">Lire le cours →</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Enrolled Students Table */}
                        <div className="space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                              <Users className="w-4 h-4 text-indigo-600" />
                              Apprenants Inscrits & Progression ({program.enrollments.length})
                            </h4>

                            {canManageTrainings && (
                              <button
                                onClick={() => onEnrollStudent(program)}
                                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors self-start sm:self-auto shadow-xs"
                              >
                                <UserPlus className="w-3.5 h-3.5" />
                                Inscrire un Membre
                              </button>
                            )}
                          </div>

                          {program.enrollments.length === 0 ? (
                            <div className="p-6 text-center bg-white rounded-xl border border-slate-200 text-xs text-slate-500 italic">
                              Aucun fidèle n'est encore inscrit à cette promotion.
                            </div>
                          ) : (
                            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                              <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs border-collapse">
                                  <thead>
                                    <tr className="bg-slate-100/70 border-b border-slate-200 text-slate-500 font-semibold">
                                      <th className="p-3">Apprenant</th>
                                      <th className="p-3">Modules Validés</th>
                                      <th className="p-3 text-center">Progression</th>
                                      <th className="p-3 text-center">Notes & Barème</th>
                                      <th className="p-3 text-center">Statut</th>
                                      <th className="p-3 text-right">Actions</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {program.enrollments.map((enr, idx) => {
                                      const member = members.find((m) => m.id === enr.memberId);
                                      if (!member) return null;
                                      const pct = Math.round((enr.completedModules.length / program.modules.length) * 100);
                                      const isCert = enr.status === 'certifié';

                                      return (
                                        <tr key={enr.memberId} className="hover:bg-slate-50/70">
                                          <td className="p-3">
                                            <div className="font-bold text-slate-900">
                                              {member.firstName} {member.lastName}
                                            </div>
                                            <div className="text-[10px] text-slate-400 font-mono">
                                              {member.matricule} • {member.phone}
                                            </div>
                                          </td>
                                          <td className="p-3">
                                            <div className="flex flex-wrap gap-1">
                                              {program.modules.map((mod) => {
                                                const done = enr.completedModules.includes(mod.id);
                                                return canManageTrainings ? (
                                                  <button
                                                    key={mod.id}
                                                    onClick={() => handleToggleModule(program, idx, mod.id)}
                                                    title={`Module ${mod.order}: ${mod.title} (${done ? 'Validé' : 'Non validé'})`}
                                                    className={`px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 transition-all ${
                                                      done
                                                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                                        : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                                                    }`}
                                                  >
                                                    {done ? <CheckSquare className="w-3 h-3" /> : <Square className="w-3 h-3" />}
                                                    <span>M{mod.order}</span>
                                                  </button>
                                                ) : (
                                                  <span
                                                    key={mod.id}
                                                    title={`Module ${mod.order}: ${mod.title} (${done ? 'Validé' : 'Non validé'})`}
                                                    className={`px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 ${
                                                      done
                                                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                                        : 'bg-slate-100 text-slate-400'
                                                    }`}
                                                  >
                                                    {done ? <CheckSquare className="w-3 h-3" /> : <Square className="w-3 h-3" />}
                                                    <span>M{mod.order}</span>
                                                  </span>
                                                );
                                              })}
                                            </div>
                                          </td>
                                          <td className="p-3 text-center">
                                            <div className="w-20 mx-auto">
                                              <div className="text-[11px] font-bold text-slate-700 mb-0.5">
                                                {pct}%
                                              </div>
                                              <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                                <div
                                                  className={`h-full rounded-full ${pct === 100 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                                                  style={{ width: `${pct}%` }}
                                                />
                                              </div>
                                            </div>
                                          </td>
                                          <td className="p-3 text-center">
                                            {enr.averageScore !== undefined || (enr.grades && enr.grades.length > 0) ? (
                                              <div>
                                                <div className="font-mono font-bold text-slate-900 text-xs">
                                                  {enr.averageScore || 0} / 20
                                                </div>
                                                <div className="text-[10px] text-emerald-800 font-semibold truncate max-w-[120px] mx-auto">
                                                  {enr.grade || 'Validé'}
                                                </div>
                                              </div>
                                            ) : (
                                              <span className="text-[10px] text-slate-400 italic">Non noté</span>
                                            )}
                                          </td>
                                          <td className="p-3 text-center">
                                            {canManageTrainings ? (
                                              <button
                                                onClick={() => handleToggleCertify(program, idx)}
                                                title="Cliquer pour basculer le statut de certification"
                                                className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                                                  isCert
                                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                                    : 'bg-blue-50 text-blue-700 border border-blue-200'
                                                }`}
                                              >
                                                {isCert ? 'Certifié ★' : 'En cours'}
                                              </button>
                                            ) : (
                                              <span
                                                className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold ${
                                                  isCert
                                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                                    : 'bg-blue-50 text-blue-700 border border-blue-200'
                                                }`}
                                              >
                                                {isCert ? 'Certifié ★' : 'En cours'}
                                              </span>
                                            )}
                                          </td>
                                          <td className="p-3 text-right">
                                            <div className="flex items-center justify-end gap-1.5">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  if (canManageTrainings && !isCert) {
                                                    handleToggleCertify(program, idx);
                                                  }
                                                  onViewCertificate(member, program, { ...enr, status: 'certifié' });
                                                }}
                                                className={`px-2.5 py-1.5 rounded-lg font-bold text-[11px] flex items-center gap-1 shadow-2xs cursor-pointer whitespace-nowrap transition-all ${
                                                  isCert
                                                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border border-amber-600/40'
                                                    : 'bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300'
                                                }`}
                                                title="Générer, personnaliser et imprimer l'attestation ou diplôme officiel"
                                              >
                                                <Award className="w-3.5 h-3.5 text-amber-800" />
                                                <span>Diplôme</span>
                                              </button>

                                              <GroupedActionMenu
                                                label="Actions élève"
                                                triggerVariant="icon"
                                                placement="top-right"
                                                menuWidthClass="w-56"
                                                sections={[
                                                  {
                                                    items: [
                                                      {
                                                        id: `grade-${member.id}`,
                                                        label: 'Noter & Barème',
                                                        description: 'Saisir les notes et mentions',
                                                        icon: <Calculator className="w-4 h-4 text-indigo-600" />,
                                                        onClick: () =>
                                                          setGradingTarget({ member, program, enrollment: enr }),
                                                        hidden: !canManageTrainings,
                                                      },
                                                      {
                                                        id: `transcript-${member.id}`,
                                                        label: 'Voir le Relevé de notes',
                                                        icon: <FileText className="w-4 h-4 text-blue-600" />,
                                                        onClick: () =>
                                                          setTranscriptTarget({ member, program, enrollment: enr }),
                                                      },
                                                      {
                                                        id: `cert-toggle-${member.id}`,
                                                        label: isCert ? 'Repasser en cours' : 'Valider la certification',
                                                        icon: <Award className="w-4 h-4 text-emerald-600" />,
                                                        onClick: () => handleToggleCertify(program, idx),
                                                        hidden: !canManageTrainings,
                                                      },
                                                      {
                                                        id: `unenroll-${member.id}`,
                                                        label: 'Désinscrire du cursus',
                                                        icon: <Trash2 className="w-4 h-4" />,
                                                        tone: 'danger',
                                                        onClick: () => handleRemoveEnrollment(program, idx),
                                                        hidden: !canManageTrainings,
                                                      },
                                                    ],
                                                  },
                                                ]}
                                              />
                                            </div>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* VIEW TAB 2: Dedicated Documents & Homework Library */}
      {activeViewTab === 'documents' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Documents Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={docSearchTerm}
                  onChange={(e) => setDocSearchTerm(e.target.value)}
                  placeholder="Chercher par nom de cours, devoir, fichier..."
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                />
              </div>

              <div>
                <select
                  value={docFilterType}
                  onChange={(e) => setDocFilterType(e.target.value)}
                  className="w-full py-2 px-3 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                >
                  <option value="all">Tous les types de documents</option>
                  <option value="cours">Supports de cours (PDF / Word)</option>
                  <option value="devoir">Devoirs & Travaux Pratiques</option>
                  <option value="support">Fiches Mémo & Résumés</option>
                  <option value="examen">Examens & Évaluations</option>
                </select>
              </div>

              <div>
                <select
                  value={docFilterProgram}
                  onChange={(e) => setDocFilterProgram(e.target.value)}
                  className="w-full py-2 px-3 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                >
                  <option value="all">Toutes les formations</option>
                  {trainings.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} - {p.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick Type Chips */}
            <div className="flex items-center justify-between flex-wrap gap-2 pt-1 border-t border-slate-100 text-xs">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-slate-400 text-[11px] font-medium mr-1">Filtre rapide :</span>
                <button
                  onClick={() => setDocFilterType('all')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    docFilterType === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Tous ({allDocumentsList.length})
                </button>
                <button
                  onClick={() => setDocFilterType('cours')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    docFilterType === 'cours' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Supports de cours ({allDocumentsList.filter((x) => x.doc.type === 'cours').length})
                </button>
                <button
                  onClick={() => setDocFilterType('devoir')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    docFilterType === 'devoir' ? 'bg-amber-500 text-slate-950' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Devoirs à rendre ({allDocumentsList.filter((x) => x.doc.type === 'devoir').length})
                </button>
                <button
                  onClick={() => setDocFilterType('examen')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    docFilterType === 'examen' ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Examens ({allDocumentsList.filter((x) => x.doc.type === 'examen').length})
                </button>
              </div>

              {canManageTrainings && (
                <button
                  onClick={() => handleOpenAddDoc()}
                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <FileUp className="w-3.5 h-3.5" />
                  <span>Importer un Document</span>
                </button>
              )}
            </div>
          </div>

          {/* Documents Grid */}
          {filteredDocuments.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
              <FolderDown className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800">Aucun document ne correspond à la recherche</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                {canManageTrainings
                  ? 'Modifiez vos filtres ou importez un nouveau fichier PDF ou Word pour enrichir la bibliothèque.'
                  : 'Modifiez vos filtres pour consulter les supports disponibles.'}
              </p>
              {canManageTrainings && (
                <button
                  onClick={() => handleOpenAddDoc()}
                  className="mt-4 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-xs inline-flex items-center gap-2 cursor-pointer"
                >
                  <FileUp className="w-4 h-4" />
                  <span>Importer un Cours ou Devoir</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDocuments.map(({ doc, program }) => {
                const isHomework = doc.type === 'devoir' || doc.type === 'exercice' || doc.type === 'examen';

                return (
                  <div
                    key={doc.id}
                    className="p-4 bg-white rounded-2xl border border-slate-200 hover:border-amber-400 shadow-xs hover:shadow-sm transition-all flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-2">
                      {/* Top tags */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs uppercase shrink-0 ${
                              doc.fileType === 'pdf'
                                ? 'bg-rose-100 text-rose-700 border border-rose-200'
                                : 'bg-blue-100 text-blue-700 border border-blue-200'
                            }`}
                          >
                            {doc.fileType}
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                              isHomework
                                ? 'bg-amber-100 text-amber-900 border border-amber-200'
                                : 'bg-blue-100 text-blue-900 border border-blue-200'
                            }`}
                          >
                            {doc.type === 'devoir' ? 'Devoir à Rendre' : doc.type === 'examen' ? 'Examen' : 'Support de Cours'}
                          </span>
                        </div>

                        <span className="text-[11px] font-mono text-slate-400">
                          {formatFileSize(doc.fileSize)}
                        </span>
                      </div>

                      {/* Title & Program code */}
                      <div>
                        <div className="text-[10px] font-semibold text-amber-800 uppercase tracking-wider">
                          {program.code} • {program.title}
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 leading-snug mt-0.5">
                          {doc.title}
                        </h4>
                        <p className="text-[11px] text-slate-500 font-mono truncate mt-0.5">
                          {doc.fileName}
                        </p>
                      </div>

                      {/* Description */}
                      {doc.description && (
                        <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed bg-slate-50 p-2 rounded-lg border border-slate-100">
                          {doc.description}
                        </p>
                      )}

                      {/* Due date if homework */}
                      {doc.dueDate && (
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>Date limite de remise : {doc.dueDate}</span>
                        </div>
                      )}
                    </div>

                    {/* Card Actions */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <GroupedActionMenu
                        label="Options"
                        size="sm"
                        triggerVariant="compact"
                        placement="top-left"
                        menuWidthClass="w-56"
                        sections={[
                          {
                            items: [
                              {
                                id: `lib-preview-${doc.id}`,
                                label: 'Aperçu du document',
                                icon: <Eye className="w-4 h-4 text-slate-600" />,
                                onClick: () => handlePreviewDoc(doc, program),
                              },
                              {
                                id: `lib-edit-${doc.id}`,
                                label: 'Modifier cette fiche',
                                icon: <Edit className="w-4 h-4 text-amber-600" />,
                                onClick: () => handleEditDocument(doc, program.id),
                                hidden: !canManageTrainings,
                              },
                              {
                                id: `lib-export-${doc.id}`,
                                label: 'Exporter (.ges-doc.json)',
                                icon: <Share2 className="w-4 h-4 text-blue-600" />,
                                onClick: () => handleExportSingleDoc(doc, program.title),
                              },
                              {
                                id: `lib-delete-${doc.id}`,
                                label: 'Supprimer',
                                icon: <Trash2 className="w-4 h-4" />,
                                tone: 'danger',
                                onClick: () => handleDeleteDocument(program.id, doc.id, doc.title),
                                hidden: !canManageTrainings,
                              },
                            ],
                          },
                        ]}
                      />

                      <button
                        type="button"
                        onClick={(e) => handleDownloadDoc(doc, program.title, e)}
                        className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors shadow-2xs whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Télécharger</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VIEW TAB 3: Attestations & Diplômes Officiels */}
      {activeViewTab === 'certificates' && (
        <div className="space-y-6 animate-in fade-in duration-150">
          {/* Header Banner */}
          <div className="p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl border border-amber-500/30 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-bold font-mono">
                  Éditeur & Impression A4
                </span>
                <span className="text-xs text-slate-400">• Sceau Officiel & Signatures</span>
              </div>
              <h2 className="text-xl md:text-2xl font-bold font-serif text-amber-300 flex items-center gap-2.5">
                <Award className="w-6 h-6 text-amber-400 shrink-0" />
                Attestations de Formation & Diplômes Ecclésiastiques
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                Délivrez des diplômes d'affermissement, attestations de réussite, certificats de maturité et diplômes ministériels. Chaque document est entièrement personnalisable avec 4 thèmes artistiques, mentions du jury, passages bibliques, logo et sceau de l'église.
              </p>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 gap-3 shrink-0">
              <div className="p-3 bg-white/5 border border-white/10 rounded-2xl text-center">
                <span className="text-2xl font-black text-amber-400 block font-mono">{allEnrollmentsList.length}</span>
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Apprenants</span>
              </div>
              <div className="p-3 bg-white/5 border border-white/10 rounded-2xl text-center">
                <span className="text-2xl font-black text-emerald-400 block font-mono">{certifiedCount}</span>
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Certifiés ★</span>
              </div>
            </div>
          </div>

          {/* Quick Instant Certificate Generator */}
          <div className="p-5 bg-white rounded-2xl border border-amber-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  Générer Immédiatement une Attestation ou un Diplôme
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sélectionnez un fidèle et un cursus pour concevoir et imprimer son attestation officielle sur-le-champ
                </p>
              </div>
              <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200 hidden sm:inline">
                Édition Directe
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  1. Sélectionner le Fidèle / Apprenant
                </label>
                <select
                  value={quickCertMemberId}
                  onChange={(e) => setQuickCertMemberId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs focus:bg-white focus:ring-2 focus:ring-amber-500/50"
                >
                  <option value="">-- Choisir un membre ({members.length}) --</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.firstName} {m.lastName} ({m.matricule})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  2. Sélectionner le Cursus ou la Formation
                </label>
                <select
                  value={quickCertProgramId}
                  onChange={(e) => setQuickCertProgramId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs focus:bg-white focus:ring-2 focus:ring-amber-500/50"
                >
                  <option value="">-- Choisir un programme ({trainings.length}) --</option>
                  {trainings.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.category})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={handleQuickGenerateCertificate}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
                >
                  <Award className="w-4 h-4 stroke-[2.5]" />
                  <span>Concevoir & Imprimer le Diplôme</span>
                </button>
              </div>
            </div>
          </div>

          {/* Search & Filter Bar for Certificates */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={certSearchTerm}
                  onChange={(e) => setCertSearchTerm(e.target.value)}
                  placeholder="Chercher par nom du fidèle, matricule ou cursus..."
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                />
              </div>

              <div>
                <select
                  value={certFilterStatus}
                  onChange={(e) => setCertFilterStatus(e.target.value)}
                  className="w-full py-2 px-3 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                >
                  <option value="all">Tous les statuts ({allEnrollmentsList.length})</option>
                  <option value="certified">Diplômés & Certifiés uniquement ({certifiedCount})</option>
                  <option value="pending">En cours d'apprentissage ({allEnrollmentsList.length - certifiedCount})</option>
                </select>
              </div>

              <div>
                <select
                  value={certFilterProgram}
                  onChange={(e) => setCertFilterProgram(e.target.value)}
                  className="w-full py-2 px-3 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                >
                  <option value="all">Tous les programmes</option>
                  {trainings.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Table / List of Registered Students & Diplomas */}
          {filteredCertEnrollments.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-dashed border-slate-300 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-800 text-sm">Aucune attestation ou diplôme correspondant</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Utilisez le générateur rapide ci-dessus pour sélectionner un membre et émettre son diplôme officiel, ou inscrivez des fidèles dans l'onglet « Cursus & Formations ».
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100/70 border-b border-slate-200 text-slate-500 font-semibold">
                      <th className="p-3.5">Fidèle / Apprenant</th>
                      <th className="p-3.5">Cursus & Formation</th>
                      <th className="p-3.5 text-center">Modules Validés</th>
                      <th className="p-3.5 text-center">Note & Mention</th>
                      <th className="p-3.5 text-center">Statut</th>
                      <th className="p-3.5 text-right">Actions Diplôme</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCertEnrollments.map(({ member, program, enrollment }) => {
                      const isCert = enrollment.status === 'certifié';
                      const pct = Math.round((enrollment.completedModules.length / (program.modules.length || 1)) * 100);

                      return (
                        <tr key={`${program.id}-${member.id}`} className="hover:bg-slate-50/70 transition-colors">
                          <td className="p-3.5">
                            <div className="flex items-center gap-3">
                              <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs text-white shrink-0 overflow-hidden ${!member.photoUrl ? (member.avatarBg || 'bg-amber-600') : 'bg-slate-900'}`}>
                                {member.photoUrl ? (
                                  <img src={member.photoUrl} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  <span>{member.firstName.charAt(0)}{member.lastName.charAt(0)}</span>
                                )}
                              </div>
                              <div>
                                <div className="font-bold text-slate-900">
                                  {member.firstName} {member.lastName}
                                </div>
                                <div className="text-[10px] text-slate-400 font-mono">
                                  {member.matricule} • {member.phone}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="p-3.5">
                            <div className="font-semibold text-slate-800">{program.title}</div>
                            <div className="text-[10px] text-amber-700 font-medium">
                              {program.category} • Formateur: {program.instructorName}
                            </div>
                          </td>

                          <td className="p-3.5 text-center">
                            <div className="inline-block">
                              <span className="font-bold text-slate-700 font-mono">
                                {enrollment.completedModules.length} / {program.modules.length}
                              </span>
                              <span className="text-[10px] text-slate-400 block">({pct}%)</span>
                            </div>
                          </td>

                          <td className="p-3.5 text-center">
                            <div>
                              <span className="font-mono font-bold text-slate-900">
                                {enrollment.averageScore !== undefined ? `${enrollment.averageScore}/20` : '18/20'}
                              </span>
                              <span className="text-[10px] text-emerald-800 font-semibold block truncate max-w-[120px] mx-auto">
                                {enrollment.grade || 'Très Bien'}
                              </span>
                            </div>
                          </td>

                          <td className="p-3.5 text-center">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              isCert 
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : 'bg-blue-50 text-blue-700 border border-blue-200'
                            }`}>
                              {isCert ? 'Certifié ★' : 'En cours'}
                            </span>
                          </td>

                          <td className="p-3.5 text-right">
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">
                              <button
                                type="button"
                                onClick={() => setTranscriptTarget({ member, program, enrollment })}
                                className="px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-900 font-semibold text-[11px] flex items-center gap-1 border border-blue-200 shadow-2xs cursor-pointer"
                                title="Voir le relevé de notes officiel"
                              >
                                <FileText className="w-3.5 h-3.5 text-blue-600" />
                                <span>Relevé</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  onViewCertificate(member, program, { ...enrollment, status: 'certifié' });
                                }}
                                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer border border-amber-500/50"
                                title="Ouvrir, personnaliser le thème et imprimer l'attestation ou le diplôme officiel (Format A4)"
                              >
                                <Award className="w-4 h-4 stroke-[2.5]" />
                                <span>Imprimer l'Attestation / Diplôme</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Course Reader & Study Modal */}
      {selectedProgramForReading && (
        <CourseReaderModal
          isOpen={!!selectedProgramForReading}
          program={selectedProgramForReading}
          initialModuleId={initialModuleIdForReading}
          config={config}
          onClose={() => {
            setSelectedProgramForReading(null);
            setInitialModuleIdForReading(undefined);
          }}
          onEnrollStudent={canManageTrainings ? onEnrollStudent : undefined}
          onOpenAddDocument={canManageTrainings ? (progId) => handleOpenAddDoc(progId) : undefined}
          onPreviewDocument={(doc, prog) => {
            setSelectedDocForViewer(doc);
            setSelectedDocProgram(prog);
          }}
        />
      )}

      {/* Add / Edit Course / Homework Document Modal */}
      <AddCourseDocumentModal
        isOpen={isAddDocModalOpen}
        programs={trainings}
        defaultProgramId={modalTargetProgramId}
        defaultType={modalDefaultDocType}
        docToEdit={docToEdit}
        onClose={() => {
          setIsAddDocModalOpen(false);
          setDocToEdit(null);
        }}
        onSave={handleSaveDocument}
        onUpdate={handleUpdateDocument}
      />

      {/* Grade Student Modal with Scale & Mention */}
      {gradingTarget && (
        <GradeStudentModal
          isOpen={Boolean(gradingTarget)}
          member={gradingTarget.member}
          program={gradingTarget.program}
          enrollment={gradingTarget.enrollment}
          config={config}
          onClose={() => setGradingTarget(null)}
          onSaveEnrollment={handleSaveEnrollmentGrades}
          onOpenTranscript={() => {
            const target = gradingTarget;
            setGradingTarget(null);
            setTranscriptTarget(target);
          }}
        />
      )}

      {/* Student Transcript Modal */}
      {transcriptTarget && (
        <StudentTranscriptModal
          isOpen={Boolean(transcriptTarget)}
          member={transcriptTarget.member}
          program={transcriptTarget.program}
          enrollment={transcriptTarget.enrollment}
          config={config}
          onClose={() => setTranscriptTarget(null)}
          onOpenCertificate={() => {
            const target = transcriptTarget;
            setTranscriptTarget(null);
            onViewCertificate(target.member, target.program, target.enrollment);
          }}
        />
      )}

      {/* Category Manager Modal */}
      {isCategoriesModalOpen && (
        <ManageAllCategoriesModal
          isOpen={isCategoriesModalOpen}
          config={config}
          initialTab="trainings"
          onClose={() => setIsCategoriesModalOpen(false)}
          onSaveConfig={(updatedConfig) => {
            if (onSaveConfig) {
              onSaveConfig(updatedConfig);
            }
          }}
        />
      )}

      {/* Document Viewer Modal */}
      <DocumentViewerModal
        isOpen={!!selectedDocForViewer}
        document={selectedDocForViewer}
        program={selectedDocProgram}
        onClose={() => {
          setSelectedDocForViewer(null);
          setSelectedDocProgram(null);
        }}
      />

      {/* In-App Confirmation Modal */}
      {pendingConfirm && (
        <div
          onClick={() => setPendingConfirm(null)}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-sm w-full p-5 space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold">{pendingConfirm.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  {pendingConfirm.message}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setPendingConfirm(null)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  const fn = pendingConfirm.onConfirm;
                  setPendingConfirm(null);
                  fn();
                }}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                {pendingConfirm.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Download / Feedback Notification Banner */}
      {downloadNotification && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl border border-amber-400/50 flex items-center gap-3 text-xs animate-in slide-in-from-bottom-3">
          <div className="w-7 h-7 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center font-bold">
            <Download className="w-4 h-4" />
          </div>
          <div>
            <div className="font-bold text-amber-400">Information</div>
            <div className="text-slate-200">{downloadNotification}</div>
          </div>
        </div>
      )}
    </div>
  );
};
