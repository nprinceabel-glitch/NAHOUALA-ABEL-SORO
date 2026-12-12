import React, { useState, useMemo } from 'react';
import { Member, ChurchConfig, UserRole, PastoralCardType } from '../types';
import { SecurityService, ROLE_DEFINITIONS } from '../lib/permissions';
import { formatDate } from '../lib/formatters';
import { 
  X, 
  Printer, 
  Crown, 
  ShieldCheck, 
  Cross, 
  QrCode, 
  Calendar, 
  Award, 
  CheckCircle2, 
  Lock, 
  FileText, 
  Globe, 
  BookOpen, 
  Download, 
  Sparkles,
  UserCheck,
  ChevronRight,
  Layers,
  Stamp,
  PenTool
} from 'lucide-react';
import { SignatureQuickModal } from './SignatureQuickModal';
import { SignatureService } from '../services/signatureService';

interface PastoralMissionaryCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ChurchConfig;
  allMembers: Member[];
  activeRole: UserRole;
  onSwitchToFounder?: () => void;
  initialMember?: Member | null;
}

export const PastoralMissionaryCardModal: React.FC<PastoralMissionaryCardModalProps> = ({
  isOpen,
  onClose,
  config,
  allMembers,
  activeRole,
  onSwitchToFounder,
  initialMember,
}) => {
  const isFounder = activeRole === 'fondateur';

  // Filter pastoral/missionary members or pick from list
  const pastoralMembers = useMemo(() => {
    return allMembers.filter(
      (m) => m.department === 'Pastorale' || m.status === 'ancien' || m.department === 'Intercession & Délivrance'
    );
  }, [allMembers]);

  // Selected member for the card
  const [selectedMemberId, setSelectedMemberId] = useState<string>(() => {
    if (initialMember?.id) return initialMember.id;
    if (pastoralMembers.length > 0) return pastoralMembers[0].id;
    if (allMembers.length > 0) return allMembers[0].id;
    return 'founder-direct';
  });

  const [cardType, setCardType] = useState<PastoralCardType>('pastorale');
  const [ecclesiasticalTitle, setEcclesiasticalTitle] = useState<string>('Pasteur Titulaire');
  const [jurisdiction, setJurisdiction] = useState<string>('Juridiction Nationale & Mission Internationale');
  const [legalRegNumber, setLegalRegNumber] = useState<string>(
    config.legalRegistrationNumber 
      ? `${config.legalRegistrationNumber}${config.officialJournalNumber ? ` • ${config.officialJournalNumber}` : ''}`
      : 'Récépissé N° 142/INT/DGAT/DAG/SDVA • Conforme Lois Nationales & Int.'
  );
  const [ordinationDate, setOrdinationDate] = useState<string>(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 3);
    return d.toISOString().slice(0, 10);
  });
  const [issueDate, setIssueDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [expiryDate, setExpiryDate] = useState<string>(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 3);
    return d.toISOString().slice(0, 10);
  });
  const [activeSide, setActiveSide] = useState<'both' | 'recto' | 'verso'>('both');
  const [customMinisterName, setCustomMinisterName] = useState<string>('');
  const [customPhotoUrl, setCustomPhotoUrl] = useState<string>('');
  const [authPinInput, setAuthPinInput] = useState<string>('');
  const [authError, setAuthError] = useState<string>('');
  const [customFounderSignatureUrl, setCustomFounderSignatureUrl] = useState<string | undefined>(() =>
    SignatureService.resolveRoleSignature('fondateur', config, config.leadPastor)
  );
  const founderStampUrl = SignatureService.resolveRoleStamp('fondateur', config, {
    collaboratorName: config.leadPastor,
  });
  const [isFounderSigModalOpen, setIsFounderSigModalOpen] = useState<boolean>(false);

  // Selected member object or fallback to Founder
  const memberObj: Member = useMemo(() => {
    if (selectedMemberId === 'founder-direct') {
      return {
        id: 'founder-direct',
        matricule: 'FOND-GES-001',
        firstName: config.leadPastor?.split(' ')?.[0] || 'Pasteur',
        lastName: config.leadPastor?.split(' ')?.slice(1)?.join(' ') || 'Fondateur',
        gender: 'M',
        phone: config.phone,
        email: config.email,
        address: config.address,
        city: 'Siège Central',
        joinDate: '2020-01-01',
        status: 'ancien',
        department: 'Pastorale',
        cellGroup: 'Direction Générale',
        isBaptized: true,
        maritalStatus: 'Marié(e)',
        photoUrl: undefined,
      };
    }
    const found = allMembers.find((m) => m.id === selectedMemberId);
    if (found) return found;
    return (
      allMembers[0] || {
        id: 'default',
        matricule: 'MIN-001',
        firstName: 'Pasteur',
        lastName: 'Titulaire',
        gender: 'M',
        phone: config.phone,
        email: config.email,
        address: config.address,
        city: 'Abidjan',
        joinDate: '2022-01-01',
        status: 'actif',
        department: 'Pastorale',
        cellGroup: 'Cellule Béthel',
        isBaptized: true,
        maritalStatus: 'Marié(e)',
      }
    );
  }, [selectedMemberId, allMembers, config]);

  const ministerDisplayName = customMinisterName.trim() || `${memberObj.firstName} ${memberObj.lastName}`;
  const ministerPhoto = customPhotoUrl || memberObj.photoUrl;

  const cardMatricule = cardType === 'pastorale' 
    ? `PAST-${config.acronym || 'GES'}-${memberObj.matricule.replace(/[^\w]/g, '')}`
    : `MISS-INT-${config.acronym || 'GES'}-${memberObj.matricule.replace(/[^\w]/g, '')}`;

  const handlePrint = () => {
    window.print();
  };

  const handleFounderAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (SecurityService.verifyPin('fondateur', authPinInput)) {
      SecurityService.setActiveRole('fondateur');
      setAuthError('');
      if (onSwitchToFounder) onSwitchToFounder();
    } else {
      setAuthError('Code PIN Fondateur incorrect (Par défaut : 0000).');
    }
  };

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl overflow-hidden my-auto animate-in fade-in flex flex-col max-h-[92vh]"
      >
        
        {/* Top Header */}
        <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 px-6 py-4 text-white flex items-center justify-between border-b border-amber-500/30 no-print shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-serif font-black tracking-wide text-amber-300">
                  Éditeur de Carte Pastorale & Missionnaire
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                  Accréditation Officielle
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                Lois nationales et conventions internationales des ministères du culte • Sceau du Pasteur Fondateur
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isFounder && (
              <button
                type="button"
                onClick={handlePrint}
                className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimer la Carte</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ACCESS CONTROL CHECK: If not Fondateur, display strict restriction banner */}
        {!isFounder ? (
          <div className="p-8 sm:p-12 text-center space-y-6 flex-1 flex flex-col items-center justify-center bg-slate-50">
            <div className="w-20 h-20 rounded-3xl bg-amber-500/15 border-2 border-amber-500/40 text-amber-600 flex items-center justify-center shadow-lg">
              <Lock className="w-10 h-10" />
            </div>

            <div className="max-w-md space-y-2">
              <span className="text-xs uppercase font-extrabold text-amber-800 tracking-widest bg-amber-100 px-3 py-1 rounded-full">
                Prérogative Sacerdotale Réservée
              </span>
              <h3 className="text-xl sm:text-2xl font-serif font-black text-slate-950">
                Accès Réservé au Pasteur Fondateur
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Conformément aux statuts canoniques et ecclésiastiques de l'église, ainsi qu'aux lois nationales et internationales régissant l'exercice du ministère du culte et de l'aumônerie, <strong>seul le Pasteur Fondateur</strong> est légalement et spirituellement habilité à générer, signer et accréditer les cartes pastorales et les cartes de missionnaire international.
              </p>
            </div>

            {/* Unlock as founder prompt */}
            <form onSubmit={handleFounderAuth} className="w-full max-w-sm p-5 rounded-2xl bg-white border border-slate-200 shadow-md space-y-3">
              <div className="text-xs font-bold text-slate-800 flex items-center justify-center gap-1.5">
                <Crown className="w-4 h-4 text-amber-500" />
                <span>Déverrouiller avec le Code PIN Fondateur :</span>
              </div>

              <div className="flex gap-2">
                <input
                  type="password"
                  value={authPinInput}
                  onChange={(e) => setAuthPinInput(e.target.value)}
                  placeholder="Code PIN Fondateur (ex: 0000)"
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs text-center font-mono tracking-widest focus:ring-2 focus:ring-amber-500 outline-none"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-400 font-bold text-xs transition-colors cursor-pointer"
                >
                  Accéder
                </button>
              </div>

              {authError && (
                <p className="text-[11px] text-rose-600 font-semibold">{authError}</p>
              )}
            </form>
          </div>
        ) : (
          /* FONDATEUR IS AUTHENTICATED: Full Generation Studio */
          <div className="flex-1 min-h-0 overflow-auto p-4 sm:p-6 space-y-6">
            
            {/* Top configuration controls bar */}
            <div className="no-print p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-600" />
                  Paramètres d'Accréditation Légale de la Carte
                </span>
                <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 text-xs">
                  <button
                    type="button"
                    onClick={() => setActiveSide('both')}
                    className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                      activeSide === 'both' ? 'bg-amber-500 text-slate-950 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    Recto & Verso
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSide('recto')}
                    className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                      activeSide === 'recto' ? 'bg-amber-500 text-slate-950 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    Recto Seul
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSide('verso')}
                    className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                      activeSide === 'verso' ? 'bg-amber-500 text-slate-950 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    Verso Seul
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                {/* Select Member / Minister */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Ministre / Pasteur titulaire de la carte
                  </label>
                  <select
                    value={selectedMemberId}
                    onChange={(e) => setSelectedMemberId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 font-semibold focus:ring-2 focus:ring-amber-500 outline-none"
                  >
                    <option value="founder-direct">👑 {config.leadPastor || 'Pasteur Fondateur'} (Fondateur)</option>
                    <optgroup label="Membres & Pasteurs du Répertoire">
                      {allMembers.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.firstName} {m.lastName} ({m.matricule} • {m.department})
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                {/* Card Type */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Type d'Accréditation Ministérielle
                  </label>
                  <select
                    value={cardType}
                    onChange={(e) => setCardType(e.target.value as PastoralCardType)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 font-semibold focus:ring-2 focus:ring-amber-500 outline-none"
                  >
                    <option value="pastorale">📜 CARTE PASTORALE OFFICIELLE</option>
                    <option value="missionnaire">🌍 CARTE DE MISSIONNAIRE INTERNATIONAL</option>
                  </select>
                </div>

                {/* Ecclesiastical Title */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Titre & Charge Ecclésiastique
                  </label>
                  <select
                    value={ecclesiasticalTitle}
                    onChange={(e) => setEcclesiasticalTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 font-semibold focus:ring-2 focus:ring-amber-500 outline-none"
                  >
                    <option value="Pasteur Titulaire">Pasteur Titulaire</option>
                    <option value="Pasteur Principal & Visionnaire">Pasteur Principal & Visionnaire</option>
                    <option value="Pasteur de Région & Superviseur">Pasteur de Région & Superviseur</option>
                    <option value="Pasteur Associé / Co-Pasteur">Pasteur Associé / Co-Pasteur</option>
                    <option value="Missionnaire Apostolique International">Missionnaire Apostolique International</option>
                    <option value="Évangéliste du Réveil Itinérant">Évangéliste du Réveil Itinérant</option>
                    <option value="Apôtre & Prélat">Apôtre & Prélat</option>
                    <option value="Docteur en Théologie">Docteur en Théologie</option>
                    <option value="Ancien Ordonné">Ancien Ordonné</option>
                  </select>
                </div>

                {/* Jurisdiction */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Juridiction Ministérielle
                  </label>
                  <input
                    type="text"
                    value={jurisdiction}
                    onChange={(e) => setJurisdiction(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300"
                  />
                </div>

                {/* Legal Registration Number */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    N° d'Agrément Officiel / Récépissé Légal
                  </label>
                  <input
                    type="text"
                    value={legalRegNumber}
                    onChange={(e) => setLegalRegNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300"
                  />
                </div>

                {/* Dates */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Émise le</label>
                    <input
                      type="date"
                      value={issueDate}
                      onChange={(e) => setIssueDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Expire le</label>
                    <input
                      type="date"
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-slate-300"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* PRINTABLE OFFICIAL CARDS DISPLAY (RECTO & VERSO) */}
            <div className="flex flex-col items-center justify-center gap-8 py-2">
              
              {/* Card Container Layout */}
              <div className="flex flex-col md:flex-row items-center justify-center gap-6 w-full print:block print:space-y-6">
                
                {/* --- 1. RECTO CARD --- */}
                {(activeSide === 'both' || activeSide === 'recto') && (
                  <div className="w-full max-w-[420px] aspect-[85.6/53.98] rounded-2xl overflow-hidden shadow-2xl border-2 border-amber-500/80 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white relative flex flex-col justify-between p-4 selection:bg-none print:shadow-none print:border-slate-800">
                    
                    {/* Security Microprint & Watermark Background */}
                    <div className="absolute inset-0 bg-radial from-amber-500/10 via-transparent to-transparent pointer-events-none" />
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-5 pointer-events-none">
                      <Cross className="w-64 h-64 text-amber-300 stroke-[1]" />
                    </div>

                    {/* Top Church Header Banner */}
                    <div className="flex items-center justify-between border-b border-amber-500/40 pb-2 relative z-10">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-xl bg-white p-1 border border-amber-400 flex items-center justify-center shadow-xs overflow-hidden shrink-0">
                          {config.logoUrl ? (
                            <img src={config.logoUrl} alt={config.acronym} className="w-full h-full object-contain" />
                          ) : (
                            <Cross className="w-6 h-6 text-amber-600 stroke-[2.5]" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-serif font-black tracking-wider uppercase text-amber-300">
                              {config.acronym}
                            </span>
                            <span className="text-[8px] bg-amber-500/30 text-amber-200 px-1.5 py-0.2 rounded-full font-bold">
                              {cardType === 'pastorale' ? 'MINISTÈRE SACERDOTAL' : 'MISSION MONDIALE'}
                            </span>
                          </div>
                          <h4 className="text-[10px] font-bold uppercase text-white tracking-tight line-clamp-1">
                            {config.churchName}
                          </h4>
                          <p className="text-[7.5px] text-slate-300 italic line-clamp-1">
                            {jurisdiction}
                          </p>
                        </div>
                      </div>

                      {/* Security Shield Badge */}
                      <div className="flex flex-col items-end">
                        <div className="w-6 h-6 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center font-black shadow-xs">
                          <Crown className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[7px] text-amber-400 font-mono font-bold mt-0.5">
                          ISO-CR80
                        </span>
                      </div>
                    </div>

                    {/* Middle Section: Photo & Minister Information */}
                    <div className="flex items-center gap-3.5 my-auto relative z-10 py-1">
                      {/* Photo Box */}
                      <div className="relative shrink-0">
                        <div className="w-20 h-24 rounded-xl overflow-hidden border-2 border-amber-400 shadow-lg bg-slate-800">
                          {ministerPhoto ? (
                            <img src={ministerPhoto} alt={ministerDisplayName} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-blue-700 text-white font-serif text-2xl font-bold">
                              {ministerDisplayName.charAt(0)}
                            </div>
                          )}
                        </div>
                        <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs">
                          <ShieldCheck className="w-3.5 h-3.5" />
                        </div>
                      </div>

                      {/* Minister Details */}
                      <div className="min-w-0 space-y-1 flex-1">
                        <div className="inline-block px-2 py-0.5 rounded-md bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black text-[9px] uppercase tracking-wider shadow-2xs">
                          {ecclesiasticalTitle}
                        </div>

                        <h3 className="text-sm font-serif font-black text-white leading-tight truncate">
                          {ministerDisplayName}
                        </h3>

                        <div className="space-y-0.5 text-[9px] text-slate-300 font-mono">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400">Matricule :</span>
                            <span className="text-amber-300 font-bold">{cardMatricule}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400">Ordination :</span>
                            <span className="text-slate-200">{formatDate(ordinationDate)}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400">Validité :</span>
                            <span className="text-emerald-400 font-bold">
                              {formatDate(issueDate)} - {formatDate(expiryDate)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Microprint & Founder Hologram Strip */}
                    <div className="border-t border-amber-500/40 pt-1.5 flex items-center justify-between text-[8px] relative z-10">
                      <div className="truncate text-slate-300 pr-2">
                        <span className="font-bold text-amber-300">Légalité :</span> {legalRegNumber}
                      </div>
                      <div className="flex items-center gap-1 text-amber-400 font-serif font-bold uppercase tracking-wider shrink-0">
                        <Sparkles className="w-2.5 h-2.5" />
                        <span>Carte Officielle</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* --- 2. VERSO CARD --- */}
                {(activeSide === 'both' || activeSide === 'verso') && (
                  <div className="w-full max-w-[420px] aspect-[85.6/53.98] rounded-2xl overflow-hidden shadow-2xl border-2 border-amber-500/80 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white relative flex flex-col justify-between p-4 selection:bg-none print:shadow-none print:border-slate-800">
                    
                    {/* Background Seal */}
                    <div className="absolute inset-0 bg-radial from-amber-500/5 to-transparent pointer-events-none" />

                    {/* International Protection & Ecclesiastical Immunity Notice */}
                    <div className="relative z-10 space-y-1">
                      <div className="flex items-center justify-between border-b border-amber-500/30 pb-1">
                        <span className="text-[8.5px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1">
                          <Globe className="w-3 h-3 text-amber-400" />
                          Convention Internationale des Ministères du Culte
                        </span>
                        <span className="text-[7.5px] text-slate-400 font-mono">
                          Art. 18 DUDH & Statuts
                        </span>
                      </div>

                      <p className="text-[7.8px] leading-tight text-slate-300 text-justify italic">
                        « Les autorités civiles, militaires, administratives, douanières et diplomatiques sont priées de faciliter l'exercice du ministère sacerdotal et missionnaire du porteur de la présente carte, de lui accorder protection et assistance pour l'accomplissement des sacrements, de l'aumônerie et de ses déplacements. »
                      </p>
                    </div>

                    {/* Bottom Area: QR Code, Founder Signature & Official Seal */}
                    <div className="grid grid-cols-3 gap-2 items-center relative z-10 pt-2 border-t border-amber-500/30">
                      
                      {/* Left: Verification QR Code */}
                      <div className="flex flex-col items-center text-center">
                        <div className="p-1 rounded-lg bg-white text-slate-950 shadow-md">
                          {/* QR Code SVG / Icon */}
                          <QrCode className="w-11 h-11 text-slate-950" />
                        </div>
                        <span className="text-[6.5px] text-amber-300 font-mono mt-0.5 font-bold">
                          Authenticité Vérifiée
                        </span>
                      </div>

                      {/* Middle: Golden Seal / Cachet */}
                      <div className="flex flex-col items-center text-center">
                        <div className="w-12 h-12 rounded-full bg-white/95 p-0.5 flex items-center justify-center shadow-inner">
                          <img src={founderStampUrl} alt="Sceau Officiel" className="max-w-full max-h-full object-contain" />
                        </div>
                        <span className="text-[6.5px] text-slate-400 mt-0.5 font-semibold">
                          Cachet de l'Ordre
                        </span>
                      </div>

                      {/* Right: Founder Signature */}
                      <div className="flex flex-col items-center text-center">
                        <button
                          type="button"
                          onClick={() => setIsFounderSigModalOpen(true)}
                          title="Cliquer pour signer ou choisir une signature conservée"
                          className="h-9 flex items-center justify-center cursor-pointer group"
                        >
                          {customFounderSignatureUrl ? (
                            <div className="h-8 px-1.5 py-0.5 rounded bg-white/95 flex items-center justify-center">
                              <img src={customFounderSignatureUrl} alt="Signature" className="max-h-full max-w-[78px] object-contain" />
                            </div>
                          ) : (
                            <span className="font-serif italic text-amber-300 text-xs font-black tracking-wide border-b border-amber-400/60 pb-0.5 group-hover:text-amber-200 flex items-center gap-1">
                              <span>{config.leadPastor || 'Pasteur Fondateur'}</span>
                              <PenTool className="w-2.5 h-2.5 no-print opacity-70" />
                            </span>
                          )}
                        </button>
                        <span className="text-[7px] text-amber-300 font-bold uppercase tracking-tight block">
                          Le Pasteur Fondateur
                        </span>
                        <span className="text-[6px] text-slate-400 italic">
                          Accréditation Souveraine
                        </span>
                      </div>
                    </div>

                    {/* Footer Address */}
                    <div className="text-center text-[7px] text-slate-400 border-t border-white/10 pt-1 leading-none">
                      Siège Central : {config.address} • Tél: {config.phone} • Email: {config.email}
                    </div>
                  </div>
                )}
              </div>

              {/* Informative legal footnote */}
              <div className="no-print max-w-2xl text-center space-y-1 text-slate-500 text-[11px] bg-slate-50 p-3 rounded-2xl border border-slate-200">
                <p className="font-semibold text-slate-700">
                  ℹ️ Normes Internationales de Plastification & Format Portefeuille :
                </p>
                <p>
                  Ce format correspond exactement au gabarit standard carte d'identité / badge officiel CR80 (85.60 mm × 53.98 mm). Vous pouvez l'imprimer directement sur carte PVC recto-verso ou sur papier photo glacé avec plastification à chaud.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Modal Footer */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex items-center justify-between no-print shrink-0">
          <span className="text-[11px] text-slate-500 italic">
            Carte protégée et certifiée par le Pasteur Fondateur • GES-E-PRO
          </span>
          <div className="flex items-center gap-2">
            {isFounder && (
              <button
                type="button"
                onClick={handlePrint}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimer en Pleine Page</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>

      <SignatureQuickModal
        isOpen={isFounderSigModalOpen}
        onClose={() => setIsFounderSigModalOpen(false)}
        title="Signature du Pasteur Fondateur"
        subtitle="Signez ou sélectionnez la signature officielle du Pasteur Fondateur conservée dans le répertoire."
        initialSignatureUrl={customFounderSignatureUrl}
        config={config}
        ownerLabel={config.leadPastor || 'Pasteur Fondateur'}
        ownerRole="Pasteur Fondateur"
        onApplySignature={(url) => {
          setCustomFounderSignatureUrl(url);
          SignatureService.saveRoleSignature('fondateur', url, {
            collaboratorName: config.leadPastor,
            config,
          });
        }}
      />
    </div>
  );
};
