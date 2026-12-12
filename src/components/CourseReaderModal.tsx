import React, { useState } from 'react';
import { TrainingProgram, CourseLesson, ChurchConfig, CourseDocument } from '../types';
import {
  exportLessonToText,
  exportFullProgramToText,
  generatePrintableHtmlCourse,
  downloadTextFile
} from '../lib/courseExporter';
import {
  downloadCourseDocument,
  formatFileSize
} from '../services/documentStorage';
import {
  X,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  BookMarked,
  Share2,
  Printer,
  Download,
  FileText,
  Sparkles,
  Flame,
  Award,
  ArrowLeft,
  ArrowRight,
  GraduationCap,
  HelpCircle,
  FolderDown,
  FileUp,
  Calendar,
  Eye,
  Paperclip
} from 'lucide-react';

interface CourseReaderModalProps {
  isOpen: boolean;
  program: TrainingProgram;
  initialModuleId?: string;
  config: ChurchConfig;
  onClose: () => void;
  onEnrollStudent?: (program: TrainingProgram) => void;
  onOpenAddDocument?: (programId: string) => void;
  onPreviewDocument?: (doc: CourseDocument, program: TrainingProgram) => void;
}

export const CourseReaderModal: React.FC<CourseReaderModalProps> = ({
  isOpen,
  program,
  initialModuleId,
  config,
  onClose,
  onEnrollStudent,
  onOpenAddDocument,
  onPreviewDocument,
}) => {
  const [activeTab, setActiveTab] = useState<'lessons' | 'documents'>('lessons');
  const [selectedModuleIndex, setSelectedModuleIndex] = useState<number>(() => {
    if (initialModuleId) {
      const idx = program.modules.findIndex((m) => m.id === initialModuleId);
      return idx >= 0 ? idx : 0;
    }
    return 0;
  });

  const [selectedLessonIndex, setSelectedLessonIndex] = useState<number>(0);
  const [showDownloadMenu, setShowDownloadMenu] = useState<boolean>(false);
  const [downloadSuccessMsg, setDownloadSuccessMsg] = useState<string | null>(null);

  const [readLessons, setReadLessons] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(`midf_read_lessons_${program.id}`);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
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

  const currentModule = program.modules[selectedModuleIndex] || program.modules[0];
  const lessons: CourseLesson[] = currentModule?.lessons && currentModule.lessons.length > 0
    ? currentModule.lessons
    : [
        {
          id: `${currentModule?.id}-def-1`,
          title: currentModule?.title || 'Contenu Fondamental du Module',
          durationMinutes: 45,
          keyVerse: 'Josué 1:8 - « Que ce livre de la loi ne s\'éloigne point de ta bouche; médite-le jour et nuit... »',
          biblicalReferences: ['2 Timothée 3:16-17', 'Hébreux 4:12'],
          mainPoints: [
            currentModule?.description || 'Enseignement fondamental biblique pour la croissance spirituelle.',
            'Étude approfondie des textes sacrés et des principes doctrinaux de la foi.',
            'Mise en pratique au sein de l\'église locale et de la vie quotidienne.'
          ],
          practicalApplication: 'Méditer ce module dans la prière et appliquer les résolutions bibliques dès cette semaine.',
          prayerFocus: 'Prière pour l\'enracinement dans la Parole et la manifestation des fruits du Saint-Esprit.'
        }
      ];

  const currentLesson = lessons[selectedLessonIndex] || lessons[0];
  const isLessonRead = !!readLessons[currentLesson.id];

  const toggleLessonRead = (lessonId: string) => {
    const updated = { ...readLessons, [lessonId]: !readLessons[lessonId] };
    setReadLessons(updated);
    try {
      localStorage.setItem(`midf_read_lessons_${program.id}`, JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadSingleLesson = () => {
    const textContent = exportLessonToText(currentLesson, currentModule.title, program, config);
    const cleanTitle = currentLesson.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30);
    const filename = `${program.code}-module-${selectedModuleIndex + 1}-lecon-${selectedLessonIndex + 1}-${cleanTitle}.txt`;
    downloadTextFile(filename, textContent);
    triggerSuccessFeedback(`Fiche "${currentLesson.title}" téléchargée avec succès !`);
  };

  const handleDownloadFullSyllabus = () => {
    const textContent = exportFullProgramToText(program, config);
    const filename = `MIDF-SYLLABUS-${program.code}-${program.title.replace(/[^a-zA-Z0-9]/g, '_')}.txt`;
    downloadTextFile(filename, textContent);
    triggerSuccessFeedback(`Manuel complet du cours ${program.code} téléchargé en fichier texte !`);
  };

  const handleDownloadHtmlBooklet = () => {
    const htmlContent = generatePrintableHtmlCourse(program, config);
    const filename = `MIDF-MANUEL-COURS-${program.code}.html`;
    downloadTextFile(filename, htmlContent, 'text/html;charset=utf-8');
    triggerSuccessFeedback(`Livre de cours HTML/PDF prêt à l'emploi téléchargé !`);
  };

  const triggerSuccessFeedback = (msg: string) => {
    setDownloadSuccessMsg(msg);
    setShowDownloadMenu(false);
    setTimeout(() => {
      setDownloadSuccessMsg(null);
    }, 4000);
  };

  const handleShareWhatsApp = () => {
    const text = `📖 *${config.acronym} - ${program.title}*\n` +
      `*Code :* ${program.code}\n\n` +
      `*Module ${selectedModuleIndex + 1}:* ${currentModule.title}\n` +
      `*Leçon :* ${currentLesson.title}\n\n` +
      `📜 *Verset clé :*\n${currentLesson.keyVerse}\n\n` +
      `📌 *Points essentiels :*\n` +
      currentLesson.mainPoints.map((p) => `• ${p}`).join('\n') + `\n\n` +
      `💡 *Mise en pratique :* ${currentLesson.practicalApplication}\n\n` +
      `🔥 *Sujet de prière :* ${currentLesson.prayerFocus}\n\n` +
      `_Institut Biblique ${config.churchName}_`;

    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto print:p-0 print:bg-white animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl max-w-5xl w-full shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh] my-auto print:max-h-none print:shadow-none print:border-none"
      >
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between shrink-0 no-print">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold bg-amber-400 text-slate-950 px-2 py-0.5 rounded-sm">
                  {program.code}
                </span>
                <span className="text-xs text-amber-400 font-medium">
                  {program.category}
                </span>
                <span className="text-[11px] text-slate-400 hidden sm:inline">
                  • {program.level}
                </span>
              </div>
              <h2 className="text-base font-bold truncate max-w-md sm:max-w-xl text-white">
                {program.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 relative">
            {/* Download Dropdown */}
            <div className="relative">
              <button
                id="btn-download-course-menu"
                onClick={() => setShowDownloadMenu(!showDownloadMenu)}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                title="Télécharger les cours et le manuel sur votre appareil"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Télécharger</span>
                <ChevronRight className={`w-3.5 h-3.5 transition-transform ${showDownloadMenu ? 'rotate-90' : ''}`} />
              </button>

              {showDownloadMenu && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in zoom-in-95">
                  <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    Options de Téléchargement
                  </div>

                  <button
                    onClick={handleDownloadFullSyllabus}
                    className="w-full px-3 py-2.5 text-left text-xs hover:bg-slate-50 flex items-start gap-2.5 transition-colors cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-slate-900">Manuel Complet (Syllabus .txt)</div>
                      <div className="text-[11px] text-slate-500">Tous les modules et leçons détaillés</div>
                    </div>
                  </button>

                  <button
                    onClick={handleDownloadHtmlBooklet}
                    className="w-full px-3 py-2.5 text-left text-xs hover:bg-slate-50 flex items-start gap-2.5 transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-slate-900">Livre de Cours Interactif (.html)</div>
                      <div className="text-[11px] text-slate-500">Mise en page pro pour lecture & PDF</div>
                    </div>
                  </button>

                  <button
                    onClick={handleDownloadSingleLesson}
                    className="w-full px-3 py-2.5 text-left text-xs hover:bg-slate-50 flex items-start gap-2.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-slate-900">Fiche de la Leçon Actuelle (.txt)</div>
                      <div className="text-[11px] text-slate-500">{currentLesson.title.slice(0, 30)}...</div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={handleShareWhatsApp}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 transition-colors cursor-pointer"
              title="Partager cette leçon par WhatsApp"
            >
              <Share2 className="w-4 h-4" />
            </button>

            <button
              onClick={handlePrint}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="Imprimer cette fiche de cours"
            >
              <Printer className="w-4 h-4" />
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Download Success Notice Banner */}
        {downloadSuccessMsg && (
          <div className="bg-emerald-600 text-white px-4 py-2 text-xs font-semibold flex items-center justify-between no-print animate-in slide-in-from-top-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{downloadSuccessMsg}</span>
            </div>
            <button
              onClick={() => setDownloadSuccessMsg(null)}
              className="text-emerald-100 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Sub-header Navigation Tabs */}
        <div className="bg-slate-800 px-4 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 text-xs no-print shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <button
              onClick={() => setActiveTab('lessons')}
              className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'lessons'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Leçons & Enseignements ({program.modules.reduce((acc, m) => acc + (m.lessons?.length || 1), 0)})</span>
            </button>

            <button
              onClick={() => setActiveTab('documents')}
              className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'documents'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <FolderDown className="w-3.5 h-3.5" />
              <span>Documents & Devoirs PDF/Word ({program.documents?.length || 0})</span>
            </button>
          </div>

          {onOpenAddDocument && (
            <button
              onClick={() => onOpenAddDocument(program.id)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-amber-300 hover:text-amber-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              title="Importer un cours PDF ou devoir Word pour cette formation"
            >
              <FileUp className="w-3.5 h-3.5" />
              <span>Importer un Cours / Devoir</span>
            </button>
          )}
        </div>

        {/* Printable Header for print mode */}
        <div className="hidden print:block p-6 border-b border-slate-300 text-center space-y-1">
          <h1 className="text-xl font-bold font-serif text-slate-900">{config.churchName}</h1>
          <p className="text-xs text-slate-600 font-mono">Institut Biblique & Formations de Discipulat</p>
          <div className="text-sm font-bold text-amber-900 mt-2">
            {program.title} ({program.code}) — {currentModule.title}
          </div>
        </div>

        {activeTab === 'documents' ? (
          /* Documents & Devoirs Attached View */
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-8 bg-slate-50 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div>
                <h3 className="text-base font-bold text-slate-900 font-serif flex items-center gap-2">
                  <FolderDown className="w-5 h-5 text-amber-600" />
                  Supports de Cours & Devoirs Rattachés
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Téléchargez les manuels officiels en PDF et les sujets de devoirs en format Word (.docx)
                </p>
              </div>

              {onOpenAddDocument && (
                <button
                  onClick={() => onOpenAddDocument(program.id)}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors self-start sm:self-auto cursor-pointer"
                >
                  <FileUp className="w-4 h-4" />
                  <span>Importer un fichier (PDF/Word)</span>
                </button>
              )}
            </div>

            {!program.documents || program.documents.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
                <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h4 className="text-sm font-bold text-slate-800">Aucun document rattaché pour le moment</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Cliquez sur "Importer un fichier" pour ajouter un manuel en PDF ou un sujet de devoir en Word.
                </p>
                {onOpenAddDocument && (
                  <button
                    onClick={() => onOpenAddDocument(program.id)}
                    className="mt-4 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-xs inline-flex items-center gap-1.5"
                  >
                    <FileUp className="w-4 h-4" />
                    <span>Ajouter le premier document</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {program.documents.map((doc) => {
                  const isHomework = doc.type === 'devoir' || doc.type === 'exercice' || doc.type === 'examen';

                  return (
                    <div
                      key={doc.id}
                      className="p-4 bg-white rounded-2xl border border-slate-200 hover:border-amber-400 shadow-xs hover:shadow-sm transition-all space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-[11px] uppercase ${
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
                                  ? 'bg-amber-50 text-amber-900 border border-amber-200'
                                  : 'bg-blue-50 text-blue-900 border border-blue-200'
                              }`}
                            >
                              {doc.type === 'devoir' ? 'Devoir à Rendre' : doc.type === 'examen' ? 'Évaluation' : 'Support de Cours'}
                            </span>
                          </div>

                          <span className="text-[11px] font-mono text-slate-400">
                            {formatFileSize(doc.fileSize)}
                          </span>
                        </div>

                        <div>
                          <h4 className="text-xs font-bold text-slate-900 leading-snug">
                            {doc.title}
                          </h4>
                          <p className="text-[11px] text-slate-500 font-mono truncate mt-0.5">
                            {doc.fileName}
                          </p>
                        </div>

                        {doc.description && (
                          <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed bg-slate-50 p-2 rounded-lg">
                            {doc.description}
                          </p>
                        )}

                        {doc.dueDate && (
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200/80">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>Date limite de rendu : {doc.dueDate}</span>
                          </div>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                        {onPreviewDocument && (
                          <button
                            onClick={() => onPreviewDocument(doc, program)}
                            className="text-xs font-medium text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Aperçu</span>
                          </button>
                        )}

                        <button
                          onClick={async () => {
                            await downloadCourseDocument(doc, program.title);
                            triggerSuccessFeedback(`Fichier "${doc.fileName}" téléchargé avec succès !`);
                          }}
                          className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors shadow-2xs ml-auto cursor-pointer"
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
        ) : (
        /* Main Content: Split view (Sidebar modules + Reader) */
        <div className="flex-1 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden min-h-0">
          {/* Sidebar Modules & Lessons Navigation */}
          <div className="w-full md:w-80 bg-slate-50 border-b md:border-b-0 md:border-r border-slate-200 flex flex-col md:overflow-y-auto md:min-h-0 shrink-0 no-print">
            <div className="p-3.5 border-b border-slate-200 bg-white sticky top-0 z-10 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-amber-600" />
                Plan du Cursus
              </span>
              <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                {program.modules.length} Modules
              </span>
            </div>

            <div className="p-3 space-y-3">
              {program.modules.map((mod, mIdx) => {
                const isCurrentMod = mIdx === selectedModuleIndex;
                const modLessons = mod.lessons || [];

                return (
                  <div
                    key={mod.id}
                    className={`rounded-xl border transition-all overflow-hidden ${
                      isCurrentMod
                        ? 'bg-white border-amber-400 shadow-xs ring-1 ring-amber-400/30'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <button
                      onClick={() => {
                        setSelectedModuleIndex(mIdx);
                        setSelectedLessonIndex(0);
                      }}
                      className="w-full p-3 text-left flex items-start justify-between gap-2 cursor-pointer"
                    >
                      <div className="space-y-0.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 block">
                          Module {mIdx + 1} • {mod.durationHours}h
                        </span>
                        <h4 className="text-xs font-bold text-slate-900 line-clamp-2">
                          {mod.title}
                        </h4>
                      </div>
                      <ChevronRight
                        className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                          isCurrentMod ? 'rotate-90 text-amber-600' : ''
                        }`}
                      />
                    </button>

                    {/* Lessons list under active module */}
                    {isCurrentMod && modLessons.length > 0 && (
                      <div className="bg-slate-50/80 border-t border-slate-100 p-2 space-y-1">
                        {modLessons.map((les, lIdx) => {
                          const isCurLes = lIdx === selectedLessonIndex;
                          const read = !!readLessons[les.id];

                          return (
                            <button
                              key={les.id}
                              onClick={() => setSelectedLessonIndex(lIdx)}
                              className={`w-full text-left p-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                isCurLes
                                  ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                                  : 'text-slate-700 hover:bg-slate-200/60'
                              }`}
                            >
                              <div className="flex items-center gap-2 truncate">
                                {read ? (
                                  <CheckCircle2
                                    className={`w-3.5 h-3.5 shrink-0 ${
                                      isCurLes ? 'text-slate-950' : 'text-emerald-600'
                                    }`}
                                  />
                                ) : (
                                  <div
                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                      isCurLes ? 'bg-slate-950' : 'bg-slate-400'
                                    }`}
                                  />
                                )}
                                <span className="truncate">
                                  {lIdx + 1}. {les.title}
                                </span>
                              </div>
                              <span
                                className={`text-[10px] font-mono shrink-0 ${
                                  isCurLes ? 'text-slate-900' : 'text-slate-400'
                                }`}
                              >
                                {les.durationMinutes}m
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Quick manual download shortcut from sidebar */}
            <div className="p-3 border-t border-slate-200 bg-amber-50/50 space-y-2">
              <button
                onClick={handleDownloadFullSyllabus}
                className="w-full py-2 px-3 rounded-xl bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-2xs"
              >
                <Download className="w-3.5 h-3.5 text-amber-700" />
                <span>Télécharger Tout le Cours</span>
              </button>
            </div>

            {/* Program Details in Sidebar */}
            <div className="mt-auto p-4 border-t border-slate-200 bg-white space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-600">
                <span>Formateur :</span>
                <span className="font-semibold text-slate-900 truncate max-w-[140px]">
                  {program.instructorName}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Niveau :</span>
                <span className="font-semibold text-slate-900">{program.level}</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Horaires :</span>
                <span className="font-semibold text-slate-900">{program.schedule}</span>
              </div>
            </div>
          </div>

          {/* Lesson / Course Body */}
          <div className="flex-1 md:min-h-0 md:overflow-y-auto shrink-0 md:shrink p-4 sm:p-8 space-y-6">
            {/* Header info */}
            <div className="border-b border-slate-200 pb-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-amber-100 text-amber-900">
                    Module {selectedModuleIndex + 1} / {program.modules.length}
                  </span>
                  <span className="text-xs text-slate-500 font-medium">
                    {currentModule.title}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleDownloadSingleLesson}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-200"
                    title="Télécharger cette leçon en texte (.txt)"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-600" />
                    <span>Télécharger Leçon</span>
                  </button>

                  <button
                    onClick={() => toggleLessonRead(currentLesson.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      isLessonRead
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300'
                    }`}
                  >
                    <CheckCircle2 className={`w-4 h-4 ${isLessonRead ? 'text-emerald-600' : 'text-slate-400'}`} />
                    <span>{isLessonRead ? 'Leçon Validée ✓' : 'Marquer comme Lue'}</span>
                  </button>
                </div>
              </div>

              <h1 className="text-xl sm:text-2xl font-bold font-serif text-slate-900 pt-1">
                {currentLesson.title}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  Durée estimée : {currentLesson.durationMinutes} minutes
                </span>
                <span className="flex items-center gap-1">
                  <BookMarked className="w-3.5 h-3.5 text-blue-600" />
                  Références : {currentLesson.biblicalReferences.join(', ')}
                </span>
              </div>
            </div>

            {/* Key Verse Box */}
            <div className="p-5 rounded-2xl bg-amber-50 border-l-4 border-amber-500 text-slate-900 space-y-1.5 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-900 uppercase tracking-wider">
                <Flame className="w-4 h-4 text-amber-600" />
                <span>Verset Clé à Méditer</span>
              </div>
              <p className="text-sm sm:text-base font-serif italic text-amber-950 font-medium leading-relaxed">
                {currentLesson.keyVerse}
              </p>
            </div>

            {/* Biblical Scripture References */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-blue-600" />
                <span>Textes Bibliques Fondamentaux</span>
              </h3>
              <div className="flex flex-wrap gap-2">
                {currentLesson.biblicalReferences.map((ref, i) => (
                  <span
                    key={i}
                    className="px-3 py-1 bg-blue-50 text-blue-800 rounded-lg text-xs font-bold font-mono border border-blue-200"
                  >
                    📖 {ref}
                  </span>
                ))}
              </div>
            </div>

            {/* Main Course Points */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-600" />
                <span>Enseignement & Points Principaux</span>
              </h3>
              <div className="space-y-2.5">
                {currentLesson.mainPoints.map((point, pIdx) => (
                  <div
                    key={pIdx}
                    className="flex items-start gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <div className="w-6 h-6 rounded-full bg-slate-900 text-amber-400 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                      {pIdx + 1}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                      {point}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Practical Application */}
            <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-300 text-slate-900 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 uppercase tracking-wider">
                <Award className="w-4 h-4 text-emerald-700" />
                <span>Mise en Pratique dans la Vie Quotidienne</span>
              </div>
              <p className="text-xs sm:text-sm text-emerald-950 font-medium leading-relaxed">
                {currentLesson.practicalApplication}
              </p>
            </div>

            {/* Prayer Focus */}
            {currentLesson.prayerFocus && (
              <div className="p-5 rounded-2xl bg-rose-50 border border-rose-300 text-slate-900 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-rose-900 uppercase tracking-wider">
                  <Flame className="w-4 h-4 text-rose-600" />
                  <span>Sujet de Prière & Proclamation Prophétique</span>
                </div>
                <p className="text-xs sm:text-sm text-rose-950 font-medium leading-relaxed">
                  {currentLesson.prayerFocus}
                </p>
              </div>
            )}

            {/* Study Questions */}
            {currentLesson.studyQuestions && currentLesson.studyQuestions.length > 0 && (
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wider">
                  <HelpCircle className="w-4 h-4 text-amber-600" />
                  <span>Questions d'Assimilation & Méditation Personnelle</span>
                </div>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                  {currentLesson.studyQuestions.map((q, qIdx) => (
                    <li key={qIdx} className="flex items-start gap-2">
                      <span className="font-bold text-amber-700">Q{qIdx + 1}:</span>
                      <span>{q}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Bottom Navigation between lessons */}
            <div className="pt-6 border-t border-slate-200 flex items-center justify-between gap-3 no-print">
              <button
                disabled={selectedLessonIndex === 0 && selectedModuleIndex === 0}
                onClick={() => {
                  if (selectedLessonIndex > 0) {
                    setSelectedLessonIndex(selectedLessonIndex - 1);
                  } else if (selectedModuleIndex > 0) {
                    const prevModIdx = selectedModuleIndex - 1;
                    setSelectedModuleIndex(prevModIdx);
                    const prevLessons = program.modules[prevModIdx].lessons || [];
                    setSelectedLessonIndex(Math.max(0, prevLessons.length - 1));
                  }
                }}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Leçon précédente</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleDownloadFullSyllabus}
                  className="px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Télécharger le manuel complet"
                >
                  <Download className="w-3.5 h-3.5 text-amber-700" />
                  <span>Télécharger Tout le Cours</span>
                </button>

                <button
                  disabled={
                    selectedModuleIndex === program.modules.length - 1 &&
                    selectedLessonIndex === lessons.length - 1
                  }
                  onClick={() => {
                    if (selectedLessonIndex < lessons.length - 1) {
                      setSelectedLessonIndex(selectedLessonIndex + 1);
                    } else if (selectedModuleIndex < program.modules.length - 1) {
                      setSelectedModuleIndex(selectedModuleIndex + 1);
                      setSelectedLessonIndex(0);
                    }
                  }}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                >
                  <span>Leçon suivante</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
};
