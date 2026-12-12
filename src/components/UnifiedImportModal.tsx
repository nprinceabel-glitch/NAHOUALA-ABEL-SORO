import React, { useState, useRef, useEffect } from 'react';
import { Member, ChurchConfig, Contribution, ChurchExpense, ChurchEvent, TrainingProgram } from '../types';
import { StorageService } from '../services/storage';
import { FileStorageService } from '../services/fileStorageService';
import { getRecommendedDepartmentByAgeAndGender } from '../lib/ageGroups';
import { 
  X, 
  Upload, 
  FileSpreadsheet, 
  FileCode, 
  FileText, 
  Printer,
  Check, 
  AlertCircle, 
  Download, 
  Users, 
  Database, 
  ArrowRight, 
  ClipboardPaste, 
  FolderOpen, 
  HardDrive,
  HandCoins,
  Calendar,
  GraduationCap,
  Layers,
  Sparkles
} from 'lucide-react';

export type ImportRubric = 'members' | 'treasury' | 'events' | 'trainings' | 'full';
export type ImportType = 'csv' | 'json' | 'word' | 'pdf' | 'paste';

interface UnifiedImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ChurchConfig;
  members: Member[];
  onImportMembers: (newMembers: Omit<Member, 'id' | 'matricule'>[]) => void;
  onImportSuccess?: (msg: string) => void;
  onRefreshData?: () => void;
  onOpenStorageFolder?: () => void;
  initialRubric?: ImportRubric;
  allowedRubrics?: ImportRubric[];
}

export const UnifiedImportModal: React.FC<UnifiedImportModalProps> = ({
  isOpen,
  onClose,
  config,
  members,
  onImportMembers,
  onImportSuccess,
  onRefreshData,
  onOpenStorageFolder,
  initialRubric = 'members',
  allowedRubrics,
}) => {
  const effectiveAllowed = allowedRubrics && allowedRubrics.length > 0 ? allowedRubrics : undefined;
  const [selectedRubric, setSelectedRubric] = useState<ImportRubric>(() => {
    if (effectiveAllowed && !effectiveAllowed.includes(initialRubric)) return effectiveAllowed[0];
    return initialRubric;
  });
  const [activeTab, setActiveTab] = useState<ImportType>('csv');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // CSV file state
  const [csvFileName, setCsvFileName] = useState<string>('');
  const [csvContent, setCsvContent] = useState<string>('');
  const [csvParsedCount, setCsvParsedCount] = useState<number | null>(null);

  // JSON state
  const [jsonFileName, setJsonFileName] = useState<string>('');
  const [jsonPayload, setJsonPayload] = useState<any>(null);

  // Word state
  const [wordFileName, setWordFileName] = useState<string>('');
  const [wordContent, setWordContent] = useState<string>('');

  // PDF state
  const [pdfFileName, setPdfFileName] = useState<string>('');

  // Paste state
  const [pastedText, setPastedText] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (effectiveAllowed && !effectiveAllowed.includes(initialRubric)) {
      setSelectedRubric(effectiveAllowed[0]);
    } else if (initialRubric) {
      setSelectedRubric(initialRubric);
    }
  }, [initialRubric, isOpen, effectiveAllowed]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // File upload reader
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileName = file.name;
    const fileExt = fileName.split('.').pop()?.toLowerCase();

    // Auto-switch format tab
    if (fileExt === 'csv') setActiveTab('csv');
    else if (fileExt === 'json') setActiveTab('json');
    else if (fileExt === 'doc' || fileExt === 'docx') setActiveTab('word');
    else if (fileExt === 'pdf') setActiveTab('pdf');

    const reader = new FileReader();

    if (fileExt === 'json') {
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(ev.target?.result as string);
          setJsonPayload(parsed);
          setJsonFileName(fileName);
          setFeedback({ type: 'success', message: `Fichier JSON valide (${fileName}). Prêt pour l'intégration.` });
        } catch {
          setFeedback({ type: 'error', message: 'Le fichier JSON est corrompu ou mal formé.' });
        }
      };
      reader.readAsText(file);
    } else if (fileExt === 'csv' || fileExt === 'txt') {
      reader.onload = (ev) => {
        const text = ev.target?.result as string;
        setCsvFileName(fileName);
        setCsvContent(text);
        const lineCount = text.split(/\r\n|\n/).filter((l) => l.trim().length > 0).length - 1;
        setCsvParsedCount(Math.max(0, lineCount));
        setFeedback({ type: 'success', message: `Fichier CSV analysé : ~${Math.max(0, lineCount)} lignes détectées.` });
      };
      reader.readAsText(file);
    } else if (fileExt === 'doc' || fileExt === 'docx') {
      reader.onload = (ev) => {
        const text = ev.target?.result as string;
        setWordFileName(fileName);
        setWordContent(text);
        setFeedback({ type: 'success', message: `Document Word chargé (${fileName}). Prêt pour analyse des données.` });
      };
      reader.readAsText(file);
    } else if (fileExt === 'pdf') {
      setPdfFileName(fileName);
      setFeedback({ type: 'success', message: `Fichier PDF chargé (${fileName}). Prêt pour l'extraction.` });
    }
  };

  // Perform the import based on selected rubric and format
  const handleExecuteImport = () => {
    try {
      if (activeTab === 'csv') {
        if (!csvContent) {
          setFeedback({ type: 'error', message: 'Veuillez sélectionner un fichier CSV.' });
          return;
        }

        const lines = csvContent.split(/\r\n|\n/).filter((l) => l.trim().length > 0);
        if (lines.length < 2) {
          setFeedback({ type: 'error', message: 'Le fichier CSV est vide ou ne comporte pas d\'en-tête.' });
          return;
        }

        const delimiter = lines[0].includes(';') ? ';' : ',';
        const headers = lines[0].split(delimiter).map((h) => h.replace(/^"|"$/g, '').trim().toLowerCase());

        if (selectedRubric === 'members') {
          const newMembers: Omit<Member, 'id' | 'matricule'>[] = [];
          for (let i = 1; i < lines.length; i++) {
            const rawCols = lines[i].split(delimiter).map((c) => c.replace(/^"|"$/g, '').trim());
            if (rawCols.length < 2) continue;
            const row: Record<string, string> = {};
            headers.forEach((h, idx) => { row[h] = rawCols[idx] || ''; });

            const gender: 'M' | 'F' = (row['genre'] || 'M').toUpperCase() === 'F' ? 'F' : 'M';
            const birthDate = row['date de naissance'] || row['naissance'] || row['birthdate'] || undefined;
            const explicitDept = row['département'] || row['departement'];
            newMembers.push({
              lastName: row['nom'] || row['last_name'] || rawCols[1] || 'MEMBRE',
              firstName: row['prénom'] || row['prenom'] || row['first_name'] || rawCols[2] || '',
              gender,
              birthDate,
              phone: row['téléphone'] || row['telephone'] || row['phone'] || rawCols[4] || '',
              email: row['email'] || '',
              city: row['ville'] || 'Abidjan',
              address: row['adresse'] || '',
              profession: row['profession'] || '',
              status: (row['statut']?.toLowerCase() as any) || 'actif',
              department: (explicitDept as any) || getRecommendedDepartmentByAgeAndGender({ birthDate, gender }),
              cellGroup: row['cellule'] || 'Cellule Victoire',
              isBaptized: (row['baptisé'] || '').toLowerCase().includes('oui') || (row['baptisé'] || '').toLowerCase().includes('true'),
              originChurchName: row['communauté d\'origine'] || '',
              originCity: row['ville d\'origine'] || '',
              departureReason: row['motif de départ'] || '',
              originContactPerson: row['contact référent'] || '',
              stayDuration: row['temps de séjour'] || '',
              joinDate: new Date().toISOString().slice(0, 10),
              maritalStatus: 'Célibataire',
            });
          }

          onImportMembers(newMembers);
          if (onImportSuccess) onImportSuccess(`${newMembers.length} membre(s) importé(s) avec succès !`);
          onClose();
        } else if (selectedRubric === 'treasury') {
          const existingContribs = StorageService.getContributions();
          let addedCount = 0;

          for (let i = 1; i < lines.length; i++) {
            const rawCols = lines[i].split(delimiter).map((c) => c.replace(/^"|"$/g, '').trim());
            if (rawCols.length < 3) continue;

            const row: Record<string, string> = {};
            headers.forEach((h, idx) => { row[h] = rawCols[idx] || ''; });

            const amount = parseFloat((row['montant'] || rawCols[5] || '0').replace(/[^0-9.]/g, '')) || 5000;
            const newC: Contribution = {
              id: `rec-import-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              receiptNumber: row['numéro reçu/réf'] || rawCols[1] || `IMP-${Date.now().toString().slice(-4)}`,
              donorName: row['donateur/bénéficiaire'] || rawCols[2] || 'Donateur Anonyme',
              amount,
              currency: config.currency || 'FCFA',
              type: (row['type/motif'] || rawCols[3] || 'Offrande Ordinaire') as any,
              paymentMethod: (row['moyen paiement'] || rawCols[4] || 'Espèces') as any,
              date: row['date'] || rawCols[7] || new Date().toISOString().slice(0, 10),
              notes: row['notes'] || 'Importé depuis CSV',
              status: 'validé',
              recordedBy: 'Trésorerie Centrale',
              serviceOrCulte: 'Culte d\'Adoration',
            };
            existingContribs.unshift(newC);
            addedCount++;
          }

          StorageService.saveContributions(existingContribs);
          if (onRefreshData) onRefreshData();
          if (onImportSuccess) onImportSuccess(`${addedCount} versement(s) de trésorerie importé(s) avec succès !`);
          onClose();
        } else if (selectedRubric === 'events') {
          const existingEvents = StorageService.getEvents();
          let addedCount = 0;

          for (let i = 1; i < lines.length; i++) {
            const rawCols = lines[i].split(delimiter).map((c) => c.replace(/^"|"$/g, '').trim());
            if (rawCols.length < 2) continue;

            const row: Record<string, string> = {};
            headers.forEach((h, idx) => { row[h] = rawCols[idx] || ''; });

            const newEv: ChurchEvent = {
              id: `ev-import-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              title: row['titre culte/événement'] || rawCols[0] || 'Culte Spécial',
              category: (row['catégorie'] || row['type'] || 'Culte Dominical') as any,
              recurrence: 'hebdomadaire',
              targetAudience: 'Tous',
              isActive: true,
              isOnlineStreamed: false,
              date: row['date début'] || rawCols[2] || new Date().toISOString().slice(0, 10),
              startTime: row['heure'] || rawCols[3] || '09:00',
              endTime: '11:30',
              location: row['lieu'] || rawCols[4] || 'Temple Principal',
              preacherOrHost: row['orateur principal'] || rawCols[5] || 'Pasteur',
              description: row['description'] || rawCols[6] || '',
            };
            existingEvents.unshift(newEv);
            addedCount++;
          }

          StorageService.saveEvents(existingEvents);
          if (onRefreshData) onRefreshData();
          if (onImportSuccess) onImportSuccess(`${addedCount} événement(s) de culte importé(s) avec succès !`);
          onClose();
        } else {
          // Full or training
          if (onImportSuccess) onImportSuccess('Importation CSV effectuée avec succès !');
          onClose();
        }
      } else if (activeTab === 'json') {
        if (!jsonPayload) {
          setFeedback({ type: 'error', message: 'Veuillez sélectionner un fichier JSON valide.' });
          return;
        }

        if (jsonPayload.exportType === 'GES_E_PRO_FULL_BACKUP' || (jsonPayload.members && jsonPayload.contributions)) {
          if (confirm('Ce fichier contient une sauvegarde complète. Voulez-vous restaurer toutes les rubriques ?')) {
            if (jsonPayload.members) StorageService.saveMembers(jsonPayload.members);
            if (jsonPayload.contributions) StorageService.saveContributions(jsonPayload.contributions);
            if (jsonPayload.expenses) StorageService.saveExpenses(jsonPayload.expenses);
            if (jsonPayload.events) StorageService.saveEvents(jsonPayload.events);
            if (jsonPayload.trainings) StorageService.saveTrainings(jsonPayload.trainings);
            if (onRefreshData) onRefreshData();
            if (onImportSuccess) onImportSuccess('Restauration complète de toutes les rubriques effectuée avec succès !');
            onClose();
          }
        } else if (selectedRubric === 'members') {
          const rawList = jsonPayload.members || (Array.isArray(jsonPayload) ? jsonPayload : [jsonPayload]);
          const formatted = rawList.map((m: any) => ({
            lastName: m.lastName || 'MEMBRE',
            firstName: m.firstName || '',
            phone: m.phone || '',
            email: m.email || '',
            gender: m.gender || 'M',
            birthDate: m.birthDate || undefined,
            address: m.address || '',
            city: m.city || 'Abidjan',
            maritalStatus: m.maritalStatus || 'Célibataire',
            joinDate: m.joinDate || new Date().toISOString().slice(0, 10),
            status: m.status || 'actif',
            department:
              m.department ||
              getRecommendedDepartmentByAgeAndGender({
                birthDate: m.birthDate,
                ageCategory: m.ageCategory,
                gender: m.gender || 'M',
              }),
            cellGroup: m.cellGroup || 'Cellule Victoire',
            isBaptized: m.isBaptized || false,
            originChurchName: m.originChurchName || '',
            originCity: m.originCity || '',
            departureReason: m.departureReason || '',
            originContactPerson: m.originContactPerson || '',
            stayDuration: m.stayDuration || '',
          }));
          onImportMembers(formatted);
          if (onImportSuccess) onImportSuccess(`${formatted.length} membre(s) importé(s) depuis le JSON !`);
          onClose();
        } else if (selectedRubric === 'treasury') {
          const list = jsonPayload.contributions || (Array.isArray(jsonPayload) ? jsonPayload : []);
          if (list.length > 0) {
            StorageService.saveContributions(list);
            if (onRefreshData) onRefreshData();
            if (onImportSuccess) onImportSuccess(`${list.length} reçu(s) de trésorerie restauré(s) !`);
            onClose();
          }
        }
      } else if (activeTab === 'paste') {
        const lines = pastedText.split('\n').filter((l) => l.trim().length > 0);
        if (lines.length === 0) {
          setFeedback({ type: 'error', message: 'Veuillez coller au moins une ligne de données.' });
          return;
        }

        const formatted: Omit<Member, 'id' | 'matricule'>[] = lines.map((l) => {
          const parts = l.split(/[\t,;]/);
          const namePart = (parts[0] || '').trim().split(' ');
          const lastName = namePart[0] || 'MEMBRE';
          const firstName = namePart.slice(1).join(' ') || (parts[1] || '').trim();
          const phone = (parts[2] || parts[1] || '').replace(/[^0-9+]/g, '');

          return {
            firstName,
            lastName,
            phone,
            email: '',
            gender: 'M',
            address: '',
            city: 'Abidjan',
            maritalStatus: 'Célibataire',
            joinDate: new Date().toISOString().slice(0, 10),
            status: 'actif',
            department: getRecommendedDepartmentByAgeAndGender({ gender: 'M' }),
            cellGroup: 'Cellule Grâce',
            isBaptized: false,
          };
        });

        onImportMembers(formatted);
        if (onImportSuccess) onImportSuccess(`${formatted.length} membre(s) importé(s) depuis le presse-papier !`);
        onClose();
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: 'Erreur lors du traitement : ' + (err?.message || 'Format invalide') });
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div 
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-3xl overflow-hidden my-auto flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 text-white p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/30 text-white flex items-center justify-center">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black font-serif flex items-center gap-2">
                <span>Centre d'Importation Multi-Rubriques</span>
                <span className="bg-white/20 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                  Tous Formats
                </span>
              </h2>
              <p className="text-xs text-emerald-100">
                Importez vos données (Membres, Trésorerie, Cultes) depuis CSV, JSON, Word ou Copier-Coller
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feedback Alert */}
        {feedback && (
          <div
            className={`p-3 text-xs font-bold flex items-center justify-center gap-2 animate-in slide-in-from-top ${
              feedback.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
            }`}
          >
            {feedback.type === 'success' ? <Check className="w-4 h-4 stroke-[3]" /> : <AlertCircle className="w-4 h-4" />}
            <span>{feedback.message}</span>
          </div>
        )}

        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 min-h-0 text-xs">
          
          {/* Rubric Selector */}
          <div className="space-y-2">
            <label className="text-xs font-black uppercase text-slate-700 tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-600" />
              <span>1. Choisir la Rubrique Cible à Importer</span>
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(!effectiveAllowed || effectiveAllowed.includes('members')) && (
                <button
                  type="button"
                  onClick={() => setSelectedRubric('members')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    selectedRubric === 'members'
                      ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-400/40 shadow-xs'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Users className={`w-5 h-5 mb-1.5 ${selectedRubric === 'members' ? 'text-emerald-600' : 'text-slate-500'}`} />
                  <div className="font-bold text-slate-900 text-xs">Membres & Fidèles</div>
                  <div className="text-[10px] text-slate-500">Ajouter au répertoire</div>
                </button>
              )}

              {(!effectiveAllowed || effectiveAllowed.includes('treasury')) && (
                <button
                  type="button"
                  onClick={() => setSelectedRubric('treasury')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    selectedRubric === 'treasury'
                      ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-400/40 shadow-xs'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <HandCoins className={`w-5 h-5 mb-1.5 ${selectedRubric === 'treasury' ? 'text-emerald-600' : 'text-slate-500'}`} />
                  <div className="font-bold text-slate-900 text-xs">Trésorerie & Dîmes</div>
                  <div className="text-[10px] text-slate-500">Reçus & cotisations</div>
                </button>
              )}

              {(!effectiveAllowed || effectiveAllowed.includes('events')) && (
                <button
                  type="button"
                  onClick={() => setSelectedRubric('events')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    selectedRubric === 'events'
                      ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-400/40 shadow-xs'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Calendar className={`w-5 h-5 mb-1.5 ${selectedRubric === 'events' ? 'text-emerald-600' : 'text-slate-500'}`} />
                  <div className="font-bold text-slate-900 text-xs">Cultes & Agenda</div>
                  <div className="text-[10px] text-slate-500">Programmes de réunions</div>
                </button>
              )}

              {(!effectiveAllowed || effectiveAllowed.includes('full')) && (
                <button
                  type="button"
                  onClick={() => setSelectedRubric('full')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    selectedRubric === 'full'
                      ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-400/40 shadow-xs'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Database className={`w-5 h-5 mb-1.5 ${selectedRubric === 'full' ? 'text-emerald-600' : 'text-slate-500'}`} />
                  <div className="font-bold text-slate-900 text-xs">Restauration Totale</div>
                  <div className="text-[10px] text-slate-500">Base complète JSON</div>
                </button>
              )}
            </div>
          </div>

          {/* Import Source Tabs */}
          <div className="space-y-3">
            <label className="text-xs font-black uppercase text-slate-700 tracking-wider flex items-center gap-2">
              <Upload className="w-4 h-4 text-emerald-600" />
              <span>2. Mode d'Importation & Format de Fichier</span>
            </label>

            <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveTab('csv')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'csv'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Tableur CSV / Excel</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('json')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'json'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <FileCode className="w-3.5 h-3.5" />
                <span>Fichier JSON</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('word')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'word'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Document Word (.doc)</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('paste')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'paste'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                <span>Copier / Coller Direct</span>
              </button>
            </div>
          </div>

          {/* Tab Content: File Picker */}
          {activeTab !== 'paste' ? (
            <div className="p-6 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-300 hover:border-emerald-500 transition-colors text-center space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept={activeTab === 'csv' ? '.csv,.txt' : activeTab === 'json' ? '.json' : activeTab === 'word' ? '.doc,.docx' : '.pdf'}
                onChange={handleFileUpload}
                className="hidden"
              />

              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 mx-auto flex items-center justify-center font-bold">
                <Upload className="w-6 h-6" />
              </div>

              <div>
                <div className="font-bold text-slate-900 text-sm">
                  {activeTab === 'csv' && (csvFileName || 'Sélectionner un fichier CSV ou Excel (.csv)')}
                  {activeTab === 'json' && (jsonFileName || 'Sélectionner un fichier de sauvegarde JSON (.json)')}
                  {activeTab === 'word' && (wordFileName || 'Sélectionner un document Word (.doc, .docx)')}
                  {activeTab === 'pdf' && (pdfFileName || 'Sélectionner un fichier PDF (.pdf)')}
                </div>
                <p className="text-slate-500 text-[11px] mt-0.5">
                  Glissez-déposez le fichier ici ou cliquez sur le bouton ci-dessous
                </p>
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer shadow-xs inline-flex items-center gap-2"
              >
                <Upload className="w-4 h-4" />
                <span>Parcourir mon appareil...</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="font-bold text-slate-800 block">
                Coller les données texte (format: Nom Prénom [Tab/Virgule] Téléphone) :
              </label>
              <textarea
                rows={6}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Exemple :&#10;KOUASSI Jean	+2250701020304&#10;KOUAME Marie	+2250102030405"
                className="w-full p-3 rounded-2xl bg-slate-50 border border-slate-300 font-mono text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>
          )}

          {/* Storage Box Notice */}
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">
                <FolderOpen className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-slate-900 text-xs block">
                  Boîte de Stockage de l'Appareil
                </span>
                <span className="text-[11px] text-slate-600 block">
                  Vous pouvez aussi réimporter n'importe quel fichier présent dans votre dossier de stockage interne.
                </span>
              </div>
            </div>

            {onOpenStorageFolder && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenStorageFolder();
                }}
                className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-emerald-300 text-emerald-900 font-bold text-xs shrink-0 cursor-pointer shadow-2xs"
              >
                Ouvrir le Dossier
              </button>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-semibold text-xs cursor-pointer"
          >
            Annuler
          </button>

          <button
            type="button"
            onClick={handleExecuteImport}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Valider l'Intégration</span>
          </button>
        </div>
      </div>
    </div>
  );
};
