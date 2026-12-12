import React, { useState } from 'react';
import {
  X,
  Printer,
  Heart,
  Calendar,
  User,
  ShieldCheck,
  CheckCircle2,
  Cross,
  Plus,
  Search,
  Sparkles,
  Download,
  Trash2,
  Baby,
  PenTool
} from 'lucide-react';
import { Member, ChurchConfig, ChildDedicationRecord } from '../types';
import { StorageService } from '../services/storage';
import { formatDate } from '../lib/formatters';
import { SignaturePadBox } from './SignaturePadBox';
import { SignatureQuickModal } from './SignatureQuickModal';
import { SignatureService } from '../services/signatureService';

interface ChildDedicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ChurchConfig;
  members: Member[];
}

const DEDICATION_VERSES = [
  {
    ref: 'Proverbes 22:6',
    text: 'Instruis l\'enfant selon la voie qu\'il doit suivre ; Et quand il sera vieux, il ne s\'en détournera pas.',
  },
  {
    ref: 'Psaume 127:3',
    text: 'Voici, des fils sont un héritage de l\'Éternel, le fruit des entrailles est une récompense.',
  },
  {
    ref: 'Marc 10:14',
    text: 'Laissez venir à moi les petits enfants, et ne les en empêchez pas ; car le royaume de Dieu est pour ceux qui leur ressemblent.',
  },
  {
    ref: '1 Samuel 1:28',
    text: 'Aussi je veux le prêter à l\'Éternel : il sera toute sa vie prêté à l\'Éternel.',
  },
  {
    ref: 'Luc 2:22',
    text: 'Et, quand les jours de leur purification furent accomplis, ils le portèrent à Jérusalem, pour le présenter au Seigneur.',
  },
];

export const ChildDedicationModal: React.FC<ChildDedicationModalProps> = ({
  isOpen,
  onClose,
  config,
  members,
}) => {
  const [dedications, setDedications] = useState<ChildDedicationRecord[]>(() => {
    return StorageService.getChildDedications();
  });
  
  const [activeView, setActiveView] = useState<'list' | 'add' | 'certificate'>('list');
  const [selectedRecord, setSelectedRecord] = useState<ChildDedicationRecord | null>(dedications[0] || null);
  const [searchQuery, setSearchQuery] = useState('');

  // Form states for new dedication
  const [childFirstName, setChildFirstName] = useState('');
  const [childLastName, setChildLastName] = useState('');
  const [gender, setGender] = useState<'M' | 'F'>('M');
  const [birthDate, setBirthDate] = useState('');
  const [dedicationDate, setDedicationDate] = useState(new Date().toISOString().split('T')[0]);
  const [fatherName, setFatherName] = useState('');
  const [motherName, setMotherName] = useState('');
  const [godparents, setGodparents] = useState('');
  const [officiantPastor, setOfficiantPastor] = useState(config.leadPastor || 'Dr. Emmanuel Kouassi');
  const [selectedVerseIndex, setSelectedVerseIndex] = useState(0);
  const [notes, setNotes] = useState('');
  const [parentSignatureUrl, setParentSignatureUrl] = useState<string | undefined>(undefined);
  const [officiantSignatureUrl, setOfficiantSignatureUrl] = useState<string | undefined>(() =>
    SignatureService.resolveRoleSignature('pasteur', config, config.leadPastor)
  );
  const [certSigSlot, setCertSigSlot] = useState<'parents' | 'officiant' | null>(null);
  const churchStampUrl = SignatureService.resolveRoleStamp('pasteur', config, {
    collaboratorName: officiantPastor || config.leadPastor,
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

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!childFirstName.trim() || !childLastName.trim()) return;

    const certNum = `DED-${new Date().getFullYear()}-${String(dedications.length + 1).padStart(3, '0')}`;
    const verse = DEDICATION_VERSES[selectedVerseIndex] || DEDICATION_VERSES[0];

    const newRec = StorageService.addChildDedication({
      childFirstName: childFirstName.trim(),
      childLastName: childLastName.trim(),
      gender,
      birthDate,
      dedicationDate,
      certificateNumber: certNum,
      fatherName: fatherName.trim(),
      motherName: motherName.trim(),
      godparents: godparents.trim() || undefined,
      officiantPastor: officiantPastor.trim() || (config.leadPastor || 'Le Pasteur Principal'),
      bibleVerseRef: verse.ref,
      bibleVerseText: verse.text,
      notes: notes.trim() || undefined,
      parentSignatureUrl,
      officiantSignatureUrl: officiantSignatureUrl || config.signatureUrl,
    });

    setDedications(StorageService.getChildDedications());
    setSelectedRecord(newRec);
    setParentSignatureUrl(undefined);
    setActiveView('certificate');
  };

  const handleDelete = (id: string) => {
    if (confirm('Supprimer cet enregistrement de dédicace ?')) {
      StorageService.deleteChildDedication(id);
      const updated = StorageService.getChildDedications();
      setDedications(updated);
      if (selectedRecord?.id === id) {
        setSelectedRecord(updated[0] || null);
      }
    }
  };

  const filteredDedications = dedications.filter((d) => {
    const q = `${d.childFirstName} ${d.childLastName} ${d.fatherName} ${d.motherName} ${d.certificateNumber}`.toLowerCase();
    return q.includes(searchQuery.toLowerCase());
  });

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 print:p-0 print:bg-white print:static animate-in fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl w-full max-w-5xl max-h-[92vh] my-auto flex flex-col overflow-hidden text-slate-100 print:shadow-none print:border-none print:max-w-none print:max-h-none print:rounded-none"
      >
        
        {/* Top Header Bar */}
        <div className="px-5 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-4 flex-wrap no-print shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center">
              <Baby className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <span>Dédicace & Présentation des Enfants au Temple (ECODIM)</span>
                <span className="text-[10px] bg-amber-500/20 text-amber-300 font-bold px-2.5 py-0.5 rounded-full border border-amber-500/30">
                  {dedications.length} dédicaces enregistrées
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Consécration au Seigneur des nouveau-nés et jeunes enfants selon Luc 2:22
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeView === 'certificate' && (
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition-all shadow-md shadow-amber-500/20 cursor-pointer"
              >
                <Printer className="w-4 h-4 stroke-[2.5]" />
                <span>Imprimer le Certificat A4</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* View Switcher Tabs */}
        <div className="px-5 py-2.5 bg-slate-950/70 border-b border-slate-800 flex items-center gap-2 no-print shrink-0">
          <button
            onClick={() => setActiveView('list')}
            className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition-colors cursor-pointer ${
              activeView === 'list' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            Registre des Enfants Dédiés ({dedications.length})
          </button>
          <button
            onClick={() => setActiveView('add')}
            className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition-colors cursor-pointer flex items-center gap-1 ${
              activeView === 'add' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Enregistrer une Dédicace</span>
          </button>
          {selectedRecord && (
            <button
              onClick={() => setActiveView('certificate')}
              className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition-colors cursor-pointer ${
                activeView === 'certificate' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              Certificat Officiel A4
            </button>
          )}
        </div>

        {/* Main Content Area */}
        <div className="flex-1 min-h-0 overflow-auto p-3 sm:p-6 bg-slate-950">
          
          {/* VIEW 1: REGISTRY LIST */}
          {activeView === 'list' && (
            <div className="w-full max-w-4xl mx-auto space-y-4">
              <div className="flex items-center gap-2 max-w-md">
                <Search className="w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher par nom de l'enfant ou des parents..."
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredDedications.map((dedic) => (
                  <div
                    key={dedic.id}
                    className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-amber-500/40 transition-all flex flex-col justify-between space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center font-serif text-lg font-bold text-amber-400">
                          {dedic.gender === 'M' ? '👶' : '👧'}
                        </div>
                        <div>
                          <h4 className="font-bold text-white text-sm">
                            {dedic.childFirstName} {dedic.childLastName}
                          </h4>
                          <span className="text-[10px] font-mono text-amber-400">{dedic.certificateNumber}</span>
                          <p className="text-xs text-slate-400 mt-0.5">
                            Parents : {dedic.fatherName} & {dedic.motherName}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => handleDelete(dedic.id)}
                        className="text-slate-500 hover:text-rose-400 p-1 rounded cursor-pointer"
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="text-[11px] text-slate-400 bg-slate-950 p-2 rounded-xl border border-slate-800/80">
                      <span>Dédié le : <strong className="text-slate-200">{formatDate(dedic.dedicationDate)}</strong></span>
                      <span className="block truncate">Officiant : {dedic.officiantPastor}</span>
                    </div>

                    <button
                      onClick={() => {
                        setSelectedRecord(dedic);
                        setActiveView('certificate');
                      }}
                      className="w-full py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5 text-amber-400" />
                      <span>Afficher & Imprimer le Certificat</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VIEW 2: ADD NEW DEDICATION FORM */}
          {activeView === 'add' && (
            <form onSubmit={handleSave} className="w-full max-w-2xl bg-slate-900 border border-slate-800 p-5 rounded-3xl space-y-4 text-xs">
              <h3 className="text-sm font-bold text-white border-b border-slate-800 pb-2 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Enregistrement d'une Nouvelle Dédicace d'Enfant</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Prénom(s) de l'enfant *</label>
                  <input
                    type="text"
                    required
                    value={childFirstName}
                    onChange={(e) => setChildFirstName(e.target.value)}
                    placeholder="Ex: Samuel David"
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Nom de famille *</label>
                  <input
                    type="text"
                    required
                    value={childLastName}
                    onChange={(e) => setChildLastName(e.target.value)}
                    placeholder="Ex: Kouassi"
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Sexe</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as 'M' | 'F')}
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value="M">Garçon (Masculin)</option>
                    <option value="F">Fille (Féminin)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Date de naissance de l'enfant</label>
                  <input
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Date de présentation au temple *</label>
                  <input
                    type="date"
                    required
                    value={dedicationDate}
                    onChange={(e) => setDedicationDate(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Nom complet du père</label>
                  <input
                    type="text"
                    value={fatherName}
                    onChange={(e) => setFatherName(e.target.value)}
                    placeholder="Ex: M. Jean-Marc Diallo"
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Nom complet de la mère</label>
                  <input
                    type="text"
                    value={motherName}
                    onChange={(e) => setMotherName(e.target.value)}
                    placeholder="Ex: Mme Sarah Diallo"
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Parrains / Marraines / Témoins</label>
                  <input
                    type="text"
                    value={godparents}
                    onChange={(e) => setGodparents(e.target.value)}
                    placeholder="Ex: Dr. Emmanuel & Esther Kouassi"
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Pasteur ayant béni l'enfant *</label>
                  <input
                    type="text"
                    required
                    value={officiantPastor}
                    onChange={(e) => setOfficiantPastor(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Verset biblique de bénédiction</label>
                <select
                  value={selectedVerseIndex}
                  onChange={(e) => setSelectedVerseIndex(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                >
                  {DEDICATION_VERSES.map((v, i) => (
                    <option key={i} value={i}>{v.ref} - « {v.text.slice(0, 50)}... »</option>
                  ))}
                </select>
              </div>

              <div className="p-3.5 rounded-2xl bg-white text-slate-900 border border-slate-300 space-y-2">
                <div className="text-xs font-bold flex items-center gap-1.5 text-slate-800">
                  <PenTool className="w-3.5 h-3.5 text-blue-700" />
                  <span>Signature des Parents (Optionnelle & Conservée)</span>
                </div>
                <SignaturePadBox
                  value={parentSignatureUrl}
                  onChange={setParentSignatureUrl}
                  config={config}
                  ownerLabel={
                    fatherName || motherName
                      ? `Parents (${[fatherName, motherName].filter(Boolean).join(' & ')})`
                      : 'Parents de l’enfant'
                  }
                  ownerRole="Parents"
                  allowVaultSave={true}
                  showVaultPicker={true}
                  compact={true}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveView('list')}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-white font-bold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer"
                >
                  Enregistrer & Générer le Certificat
                </button>
              </div>
            </form>
          )}

          {/* VIEW 3: PRINTABLE CERTIFICATE A4 */}
          {activeView === 'certificate' && selectedRecord && (
            <div
              className="bg-white keep-white text-slate-900 p-10 rounded-2xl shadow-2xl mx-auto print:shadow-none print:p-8 print:m-0 print:w-full print:rounded-none flex flex-col justify-between border-8 border-double border-amber-600/40 relative"
              style={{
                width: '210mm',
                minHeight: '297mm',
                boxSizing: 'border-box',
              }}
            >
              {/* Header */}
              <div>
                <div className="text-center space-y-1 border-b-2 border-amber-600/40 pb-4">
                  <div className="w-14 h-14 mx-auto rounded-full bg-amber-500/10 border border-amber-500/40 p-1 flex items-center justify-center">
                    {config.logoUrl ? (
                      <img src={config.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                    ) : (
                      <Cross className="w-8 h-8 text-amber-700" />
                    )}
                  </div>
                  <h1 className="font-serif font-black text-xl text-slate-900 uppercase tracking-widest">
                    {config.churchName}
                  </h1>
                  <span className="text-[10px] font-mono text-amber-800 uppercase block tracking-wider">
                    {selectedRecord.certificateNumber}
                  </span>
                </div>

                {/* Solemn Title */}
                <div className="text-center my-6 space-y-1">
                  <h2 className="text-xl font-serif font-black text-amber-800 uppercase tracking-widest">
                    CERTIFICAT DE DÉDICACE & BÉNÉDICTION AU TEMPLE
                  </h2>
                  <p className="text-xs font-serif italic text-slate-600 max-w-md mx-auto">
                    « Laissez venir à moi les petits enfants, et ne les en empêchez pas » — Marc 10:14
                  </p>
                </div>

                {/* Child Name */}
                <div className="text-center my-6 py-4 bg-amber-50/50 rounded-2xl border border-amber-200">
                  <span className="text-xs uppercase text-slate-500 font-semibold block">Ce certificat atteste que l'enfant :</span>
                  <h3 className="text-2xl font-serif font-black text-slate-900 tracking-wide mt-1 uppercase">
                    {selectedRecord.childFirstName} {selectedRecord.childLastName}
                  </h3>
                  <span className="text-xs text-slate-600 block mt-1">
                    {selectedRecord.gender === 'M' ? 'Né le' : 'Née le'} {selectedRecord.birthDate ? formatDate(selectedRecord.birthDate) : '...'}
                  </span>
                </div>

                {/* Content */}
                <div className="space-y-3 text-xs leading-relaxed text-slate-700 max-w-xl mx-auto text-justify">
                  <p>
                    A été solennellement présenté(e) au Seigneur et consacré(e) à Dieu par la prière et la bénédiction pastorale selon la Parole de Dieu, le <strong>{formatDate(selectedRecord.dedicationDate)}</strong> au temple de l'église <strong>{config.churchName}</strong>.
                  </p>
                  
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-slate-500 block text-[10px]">Père :</span>
                      <strong>{selectedRecord.fatherName || 'Non renseigné'}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">Mère :</span>
                      <strong>{selectedRecord.motherName || 'Non renseignée'}</strong>
                    </div>
                    {selectedRecord.godparents && (
                      <div className="col-span-2 pt-1 border-t border-slate-200">
                        <span className="text-slate-500 block text-[10px]">Parrains / Marraines / Témoins :</span>
                        <strong>{selectedRecord.godparents}</strong>
                      </div>
                    )}
                  </div>

                  {/* Verse */}
                  <div className="text-center p-3 border-l-4 border-amber-600 bg-amber-50/40 rounded-r-xl italic font-serif text-amber-950">
                    « {selectedRecord.bibleVerseText} »
                    <span className="block font-bold text-[10px] mt-0.5 not-italic text-amber-800">— {selectedRecord.bibleVerseRef}</span>
                  </div>
                </div>
              </div>

              {/* Signatures */}
              <div className="pt-8 border-t-2 border-amber-600/40 mt-8">
                <div className="grid grid-cols-3 gap-6 text-xs text-center items-end">
                  <div>
                    <span className="font-bold text-slate-800 block">Les Parents</span>
                    <button
                      type="button"
                      onClick={() => setCertSigSlot('parents')}
                      title="Cliquer pour signer ou choisir une signature conservée"
                      className="h-14 w-full border-b border-dashed border-slate-400 flex items-center justify-center cursor-pointer group"
                    >
                      {selectedRecord.parentSignatureUrl ? (
                        <img
                          src={selectedRecord.parentSignatureUrl}
                          alt="Signature des Parents"
                          className="max-h-12 max-w-[140px] object-contain"
                        />
                      ) : (
                        <span className="text-[10px] text-slate-400 italic flex items-center gap-1 no-print">
                          <PenTool className="w-3 h-3 text-blue-600" />
                          <span>Signer ici</span>
                        </span>
                      )}
                    </button>
                  </div>

                  <div className="flex flex-col items-center">
                    <img src={churchStampUrl} alt="Sceau de l'Église" className="w-16 h-16 object-contain opacity-90" />
                    <span className="text-[9px] text-slate-500 mt-1 uppercase font-semibold">Sceau de l'Église</span>
                  </div>

                  <div>
                    <span className="font-bold text-slate-800 block">Le Pasteur Officiant</span>
                    <button
                      type="button"
                      onClick={() => setCertSigSlot('officiant')}
                      title="Cliquer pour signer ou choisir une signature conservée"
                      className="h-14 w-full flex items-center justify-center italic text-amber-900 font-serif font-bold text-sm cursor-pointer group"
                    >
                      {selectedRecord.officiantSignatureUrl ||
                      SignatureService.resolveRoleSignature('pasteur', config, selectedRecord.officiantPastor) ? (
                        <img
                          src={
                            selectedRecord.officiantSignatureUrl ||
                            SignatureService.resolveRoleSignature('pasteur', config, selectedRecord.officiantPastor)
                          }
                          alt={selectedRecord.officiantPastor}
                          className="max-h-12 max-w-[140px] object-contain"
                        />
                      ) : (
                        <span className="flex items-center gap-1">
                          <span>{selectedRecord.officiantPastor.split(' ')[0]}</span>
                          <PenTool className="w-3 h-3 text-amber-700 no-print opacity-75 group-hover:opacity-100" />
                        </span>
                      )}
                    </button>
                    <span className="text-[10px] text-slate-600 block border-t border-slate-400 pt-0.5 font-medium">
                      {selectedRecord.officiantPastor}
                    </span>
                  </div>
                </div>
              </div>

            </div>
          )}

        </div>

      </div>

      <SignatureQuickModal
        isOpen={certSigSlot !== null && selectedRecord !== null}
        onClose={() => setCertSigSlot(null)}
        title={certSigSlot === 'parents' ? 'Signature des Parents' : 'Signature du Pasteur Officiant'}
        subtitle="Signez ou sélectionnez une signature conservée. Elle sera sauvegardée sur ce certificat de dédicace."
        initialSignatureUrl={
          certSigSlot === 'parents'
            ? selectedRecord?.parentSignatureUrl
            : (selectedRecord?.officiantSignatureUrl || config.signatureUrl)
        }
        config={config}
        ownerLabel={
          certSigSlot === 'parents'
            ? `${selectedRecord?.fatherName || ''} ${selectedRecord?.motherName || ''}`.trim() || 'Parents'
            : (selectedRecord?.officiantPastor || config.leadPastor || 'Pasteur Officiant')
        }
        ownerRole={certSigSlot === 'parents' ? 'Parents' : 'Pasteur Officiant'}
        onApplySignature={(url) => {
          if (!selectedRecord) return;
          const updatedRecord: ChildDedicationRecord = {
            ...selectedRecord,
            ...(certSigSlot === 'parents'
              ? { parentSignatureUrl: url }
              : { officiantSignatureUrl: url }),
          };
          const nextList = dedications.map((d) => (d.id === updatedRecord.id ? updatedRecord : d));
          StorageService.saveChildDedications(nextList);
          setDedications(nextList);
          setSelectedRecord(updatedRecord);
        }}
      />
    </div>
  );
};
