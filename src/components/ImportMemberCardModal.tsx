import React, { useState, useRef } from 'react';
import { Member, ChurchConfig } from '../types';
import { StorageService } from '../services/storage';
import { 
  X, 
  Smartphone, 
  Upload, 
  UserPlus, 
  CheckCircle2, 
  AlertTriangle, 
  FileText, 
  User, 
  Phone, 
  MapPin, 
  Home, 
  Droplets, 
  ShieldCheck, 
  Copy,
  ClipboardPaste,
  Sparkles
} from 'lucide-react';
import { formatDate } from '../lib/formatters';

interface ImportMemberCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ChurchConfig;
  onMemberImported: (newMember: Member, isUpdated: boolean) => void;
}

export const ImportMemberCardModal: React.FC<ImportMemberCardModalProps> = ({
  isOpen,
  onClose,
  config,
  onMemberImported,
}) => {
  const [activeTab, setActiveTab] = useState<'file' | 'text'>('file');
  const [jsonText, setJsonText] = useState('');
  const [parsedMember, setParsedMember] = useState<Partial<Member> | null>(null);
  const [existingMatch, setExistingMatch] = useState<Member | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const resetState = () => {
    setJsonText('');
    setParsedMember(null);
    setExistingMatch(null);
    setError(null);
    setSuccess(null);
  };

  const parseAndVerifyData = (rawData: any) => {
    setError(null);
    try {
      // Support both wrapped payloads { type: '...', member: {...} } and direct member objects
      const memberObj = rawData.member || rawData.ficheMembre || rawData;

      if (!memberObj || typeof memberObj !== 'object') {
        setError("Format invalide : Aucune donnée de membre reconnue dans ce fichier.");
        return;
      }

      if (!memberObj.firstName && !memberObj.lastName && !memberObj.nom && !memberObj.prenom) {
        setError("Format incomplet : Le nom ou prénom du membre est manquant dans la fiche.");
        return;
      }

      const normalized: Partial<Member> = {
        firstName: memberObj.firstName || memberObj.prenom || 'Fidèle',
        lastName: memberObj.lastName || memberObj.nom || '',
        gender: (memberObj.gender === 'F' || memberObj.sexe === 'F') ? 'F' : 'M',
        phone: memberObj.phone || memberObj.telephone || '',
        email: memberObj.email || '',
        address: memberObj.address || memberObj.adresse || '',
        city: memberObj.city || memberObj.ville || 'Abidjan',
        profession: memberObj.profession || '',
        birthDate: memberObj.birthDate || memberObj.dateNaissance || undefined,
        joinDate: memberObj.joinDate || memberObj.dateInscription || new Date().toISOString().split('T')[0],
        status: memberObj.status || 'nouveau',
        department: memberObj.department || memberObj.departement || 'Intercession & Délivrance',
        cellGroup: memberObj.cellGroup || memberObj.cellule || 'Cellule Béthel - Riviera',
        isBaptized: Boolean(memberObj.isBaptized ?? memberObj.baptise),
        baptismDate: memberObj.baptismDate || undefined,
        baptismLocation: memberObj.baptismLocation || undefined,
        baptismOfficiant: memberObj.baptismOfficiant || memberObj.pasteurBapteme || undefined,
        maritalStatus: memberObj.maritalStatus || memberObj.situationMatrimoniale || 'Célibataire',
        emergencyContact: memberObj.emergencyContact || memberObj.contactUrgence || undefined,
        prayerRequests: memberObj.prayerRequests || memberObj.requetesPriere || undefined,
        pastoralNotes: memberObj.pastoralNotes || memberObj.notes || undefined,
        photoUrl: memberObj.photoUrl || memberObj.photo || undefined,
      };

      setParsedMember(normalized);

      // Check if existing member in database matches this phone or name
      const existingMembers = StorageService.getMembers();
      const cleanPhone = (normalized.phone || '').trim().replace(/\s+/g, '');
      const cleanName = `${normalized.firstName} ${normalized.lastName}`.trim().toLowerCase();

      const found = existingMembers.find((m) => {
        const p1 = m.phone.trim().replace(/\s+/g, '');
        if (cleanPhone && p1 && cleanPhone === p1) return true;
        const name2 = `${m.firstName} ${m.lastName}`.trim().toLowerCase();
        return name2 === cleanName;
      });

      setExistingMatch(found || null);
    } catch (e: any) {
      setError(`Erreur d'analyse : ${e.message || 'Contenu illisible'}`);
    }
  };

  const handleFileUpload = (file: File) => {
    setError(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const parsed = JSON.parse(text);
        parseAndVerifyData(parsed);
      } catch {
        setError("Fichier non valide : Le fichier reçu n'est pas un JSON valide.");
      }
    };
    reader.onerror = () => {
      setError("Impossible de lire ce fichier depuis votre appareil.");
    };
    reader.readAsText(file);
  };

  const handleTextParse = () => {
    setError(null);
    if (!jsonText.trim()) {
      setError("Veuillez coller le contenu de la fiche reçue.");
      return;
    }
    try {
      const parsed = JSON.parse(jsonText.trim());
      parseAndVerifyData(parsed);
    } catch {
      setError("Le texte collé ne correspond pas à un format JSON de fiche valide.");
    }
  };

  const handleInsertMember = (forceNew = false) => {
    if (!parsedMember) return;

    try {
      const dataToSave = { ...parsedMember };
      if (forceNew) {
        // If user explicitly chooses to create as separate duplicate
        const churchAcronym = (config.acronym || 'EGLISE').replace(/[^a-zA-Z0-9]/g, '').toUpperCase() || 'EGLISE';
        const randNum = Math.floor(1000 + Math.random() * 9000);
        const newMember: Member = {
          id: `m-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          matricule: `${churchAcronym}-${new Date().getFullYear()}-${randNum}`,
          firstName: dataToSave.firstName || 'Fidèle',
          lastName: dataToSave.lastName || 'Anonyme',
          gender: dataToSave.gender || 'M',
          phone: dataToSave.phone || '',
          email: dataToSave.email || '',
          address: dataToSave.address || '',
          city: dataToSave.city || 'Abidjan',
          profession: dataToSave.profession,
          birthDate: dataToSave.birthDate,
          joinDate: dataToSave.joinDate || new Date().toISOString().split('T')[0],
          status: dataToSave.status || 'nouveau',
          department: dataToSave.department || 'Intercession & Délivrance',
          cellGroup: dataToSave.cellGroup || 'Cellule Béthel - Riviera',
          isBaptized: dataToSave.isBaptized ?? false,
          baptismDate: dataToSave.baptismDate,
          baptismLocation: dataToSave.baptismLocation,
          baptismOfficiant: dataToSave.baptismOfficiant,
          maritalStatus: dataToSave.maritalStatus || 'Célibataire',
          emergencyContact: dataToSave.emergencyContact,
          prayerRequests: dataToSave.prayerRequests,
          pastoralNotes: dataToSave.pastoralNotes,
          avatarBg: dataToSave.avatarBg || 'bg-amber-600',
          photoUrl: dataToSave.photoUrl,
        };
        const list = [newMember, ...StorageService.getMembers()];
        StorageService.saveMembers(list);
        onMemberImported(newMember, false);
      } else {
        const result = StorageService.importMemberCard(dataToSave);
        onMemberImported(result.member, result.isUpdated);
      }

      setSuccess(`Fiche de ${parsedMember.firstName} ${parsedMember.lastName} insérée avec succès dans les membres de l'église !`);
      setTimeout(() => {
        resetState();
        onClose();
      }, 900);
    } catch (e: any) {
      setError(`Erreur lors de l'insertion : ${e.message}`);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 my-auto"
      >
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-4 sm:p-5 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold font-serif">Importer Fiche Membre Reçue</h2>
              <p className="text-xs text-slate-400">
                Fiche envoyée depuis un autre smartphone ou partagée par WhatsApp ({config.acronym})
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              resetState();
              onClose();
            }}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feedback Alert */}
        {error && (
          <div className="px-6 py-2.5 text-xs bg-rose-50 text-rose-800 border-b border-rose-200 flex items-center gap-2 shrink-0">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="px-6 py-2.5 text-xs bg-emerald-50 text-emerald-800 border-b border-emerald-200 flex items-center gap-2 shrink-0">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{success}</span>
          </div>
        )}

        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto flex-1 min-h-0 text-xs">
          
          {/* Instructions banner */}
          <div className="bg-amber-50/80 border border-amber-200 p-3.5 rounded-xl flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-slate-700 text-xs leading-relaxed">
              <span className="font-bold text-slate-900 block mb-0.5">Comment ça fonctionne ?</span>
              Lorsqu'un responsable ou un fidèle vous envoie sa fiche d'inscription (fichier <strong>.json</strong> ou texte copié via WhatsApp), vous pouvez l'importer directement ici pour l'intégrer automatiquement au registre des fidèles de votre église.
            </div>
          </div>

          {/* Tab Selector: Fichier vs Coller Texte */}
          {!parsedMember && (
            <div>
              <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-xl mb-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('file')}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    activeTab === 'file' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Upload className="w-4 h-4" />
                  <span>Importer le Fichier Reçu (.json)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('text')}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    activeTab === 'text' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ClipboardPaste className="w-4 h-4" />
                  <span>Coller le Texte Reçu</span>
                </button>
              </div>

              {/* Mode 1: File Upload */}
              {activeTab === 'file' && (
                <div className="space-y-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json,text/plain"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(file);
                    }}
                  />

                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-300 hover:border-amber-400 hover:bg-amber-50/40 rounded-2xl p-8 text-center cursor-pointer transition-all bg-slate-50 flex flex-col items-center justify-center gap-2"
                  >
                    <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-700 flex items-center justify-center">
                      <Upload className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="font-bold text-slate-800 text-sm block">
                        Sélectionner la fiche téléchargée sur ce téléphone
                      </span>
                      <span className="text-slate-500 text-xs">
                        Fichiers .json reçus par WhatsApp, Telegram, E-mail ou Bluetooth
                      </span>
                    </div>
                    <span className="mt-2 px-4 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs shadow-xs">
                      Parcourir les fichiers
                    </span>
                  </div>
                </div>
              )}

              {/* Mode 2: Paste Raw JSON */}
              {activeTab === 'text' && (
                <div className="space-y-3">
                  <textarea
                    rows={6}
                    value={jsonText}
                    onChange={(e) => setJsonText(e.target.value)}
                    placeholder="Collez ici les données textuelles ou le code JSON de la fiche membre reçu par message..."
                    className="w-full p-3 rounded-xl border border-slate-300 font-mono text-[11px] bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                  />
                  <button
                    type="button"
                    onClick={handleTextParse}
                    className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Analyser les Données de la Fiche</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* PARSED MEMBER PREVIEW CARD */}
          {parsedMember && (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
              
              <div className="flex items-center justify-between border-b pb-2">
                <span className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Fiche Reconnue avec Succès • Vérification avant Insertion
                </span>
                <button
                  type="button"
                  onClick={resetState}
                  className="text-xs text-slate-500 hover:text-slate-800 underline font-medium cursor-pointer"
                >
                  Changer de fichier
                </button>
              </div>

              {/* Card visual */}
              <div className="bg-slate-50 border-2 border-amber-300/80 rounded-2xl p-4.5 space-y-3">
                <div className="flex items-start gap-4">
                  {/* Avatar / Photo */}
                  <div className="w-16 h-16 rounded-xl border border-slate-200 overflow-hidden bg-white shrink-0 flex items-center justify-center shadow-xs">
                    {parsedMember.photoUrl ? (
                      <img
                        src={parsedMember.photoUrl}
                        alt={`${parsedMember.firstName} ${parsedMember.lastName}`}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-full h-full bg-slate-900 text-amber-400 flex items-center justify-center font-bold text-lg">
                        {parsedMember.firstName?.[0]}{parsedMember.lastName?.[0]}
                      </div>
                    )}
                  </div>

                  {/* Identity */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-slate-900">
                        {parsedMember.firstName} {parsedMember.lastName}
                      </h3>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-200 text-slate-800">
                        {parsedMember.gender === 'F' ? 'Femme' : 'Homme'}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                        {parsedMember.status || 'Nouveau'}
                      </span>
                    </div>

                    <div className="mt-1 space-y-1 text-slate-600 text-xs">
                      {parsedMember.phone && (
                        <div className="flex items-center gap-1.5 font-medium">
                          <Phone className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>{parsedMember.phone}</span>
                        </div>
                      )}
                      {(parsedMember.address || parsedMember.city) && (
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{parsedMember.address ? `${parsedMember.address}, ` : ''}{parsedMember.city}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-200 text-[11px]">
                  <div className="flex items-center gap-1.5 bg-white p-2 rounded-lg border border-slate-200">
                    <Home className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <div>
                      <span className="text-[10px] text-slate-400 block">Cellule de Maison :</span>
                      <span className="font-semibold text-slate-800">{parsedMember.cellGroup || 'Non assignée'}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 bg-white p-2 rounded-lg border border-slate-200">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <div>
                      <span className="text-[10px] text-slate-400 block">Département :</span>
                      <span className="font-semibold text-slate-800">{parsedMember.department || 'Général'}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 bg-white p-2 rounded-lg border border-slate-200">
                    <Droplets className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <div>
                      <span className="text-[10px] text-slate-400 block">Baptême d'eau :</span>
                      <span className="font-semibold text-slate-800">
                        {parsedMember.isBaptized ? 'Baptisé(e)' : 'Non baptisé(e)'}
                        {parsedMember.baptismDate && ` (${formatDate(parsedMember.baptismDate)})`}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 bg-white p-2 rounded-lg border border-slate-200">
                    <User className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                    <div>
                      <span className="text-[10px] text-slate-400 block">Profession :</span>
                      <span className="font-semibold text-slate-800">{parsedMember.profession || 'Non renseignée'}</span>
                    </div>
                  </div>
                </div>

                {parsedMember.emergencyContact && (
                  <div className="text-[11px] bg-white p-2 rounded-lg border border-slate-200">
                    <span className="text-[10px] text-slate-400 block">Contact d'urgence :</span>
                    <span className="font-medium text-slate-800">{parsedMember.emergencyContact}</span>
                  </div>
                )}
              </div>

              {/* Match Warning / Options */}
              {existingMatch ? (
                <div className="bg-amber-50 border border-amber-300 p-3.5 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-amber-900 font-bold">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    <span>Membre déjà existant dans le répertoire ({existingMatch.matricule})</span>
                  </div>
                  <p className="text-slate-600 text-[11px]">
                    Un membre avec le même numéro de téléphone ou nom ({existingMatch.firstName} {existingMatch.lastName}) existe déjà.
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleInsertMember(false)}
                      className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs cursor-pointer shadow-xs"
                    >
                      Mettre à jour la fiche existante
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInsertMember(true)}
                      className="px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold text-xs cursor-pointer"
                    >
                      Créer un nouveau profil (Doublon)
                    </button>
                  </div>
                </div>
              ) : (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => handleInsertMember(false)}
                    className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all"
                  >
                    <UserPlus className="w-5 h-5" />
                    <span>Insérer dans les Membres de l'Église ({config.acronym})</span>
                  </button>
                </div>
              )}

            </div>
          )}

        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-3.5 border-t border-slate-200 flex items-center justify-between">
          <span className="text-[11px] text-slate-500">
            L'insertion attribue automatiquement un matricule d'église officiel.
          </span>
          <button
            type="button"
            onClick={() => {
              resetState();
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer"
          >
            Fermer
          </button>
        </div>

      </div>
    </div>
  );
};
