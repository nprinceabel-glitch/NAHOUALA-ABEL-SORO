import React, { useState, useMemo } from 'react';
import {
  X,
  Printer,
  FileText,
  DollarSign,
  Calendar,
  User,
  ShieldCheck,
  CheckCircle2,
  Cross,
  PenTool
} from 'lucide-react';
import { Member, ChurchConfig, Contribution } from '../types';
import { formatDate } from '../lib/formatters';
import { SignatureQuickModal } from './SignatureQuickModal';
import { SignatureService } from '../services/signatureService';

interface AnnualTithingCertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ChurchConfig;
  member: Member;
  allMembers?: Member[];
  contributions: Contribution[];
}

const MONTH_NAMES = [
  'Janvier', 'Février', 'Mars', 'Avril',
  'Mai', 'Juin', 'Juillet', 'Août',
  'Septembre', 'Octobre', 'Novembre', 'Décembre'
];

export const AnnualTithingCertificateModal: React.FC<AnnualTithingCertificateModalProps> = ({
  isOpen,
  onClose,
  config,
  member: initialMember,
  allMembers = [],
  contributions,
}) => {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMemberId, setSelectedMemberId] = useState<string>(initialMember.id);
  const treasurerCollab = useMemo(() => SignatureService.resolveCollaboratorForRole('tresorier'), []);
  const [treasurerSigUrl, setTreasurerSigUrl] = useState<string | undefined>(() =>
    SignatureService.resolveRoleSignature('tresorier', config, undefined, 'annual-tithing-treasurer')
  );
  const [pastorSigUrl, setPastorSigUrl] = useState<string | undefined>(() =>
    SignatureService.resolveRoleSignature('pasteur', config, config.leadPastor, 'annual-tithing-pastor')
  );
  const [sigSlot, setSigSlot] = useState<'treasurer' | 'pastor' | null>(null);

  const treasurerStampUrl = useMemo(
    () =>
      SignatureService.resolveRoleStamp('tresorier', config, {
        collaboratorId: treasurerCollab?.id,
        collaboratorName: treasurerCollab?.name,
      }),
    [config, treasurerCollab]
  );

  const pastorStampUrl = useMemo(
    () => SignatureService.resolveRoleStamp('pasteur', config, { collaboratorName: config.leadPastor }),
    [config]
  );

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const currentMember = allMembers.find((m) => m.id === selectedMemberId) || initialMember;

  // Filter contributions for this member in the selected year
  const memberContributions = useMemo(() => {
    return contributions.filter((c) => {
      const isMemberMatch = c.memberId === currentMember.id || 
        (c.donorName && c.donorName.toLowerCase().includes(currentMember.lastName.toLowerCase()));
      const isYearMatch = c.date && c.date.startsWith(`${selectedYear}`);
      return isMemberMatch && isYearMatch;
    });
  }, [contributions, currentMember, selectedYear]);

  // Aggregate monthly amounts
  const monthlyData = useMemo(() => {
    const months = Array(12).fill(0);
    const receiptCounts = Array(12).fill(0);

    memberContributions.forEach((c) => {
      const monthIdx = parseInt(c.date.slice(5, 7), 10) - 1;
      if (monthIdx >= 0 && monthIdx < 12) {
        months[monthIdx] += c.amount;
        receiptCounts[monthIdx] += 1;
      }
    });

    return { months, receiptCounts };
  }, [memberContributions]);

  const totalAmount = memberContributions.reduce((sum, c) => sum + c.amount, 0);
  const certificateNumber = `ATT-${selectedYear}-${currentMember.matricule ? currentMember.matricule.replace(/\D/g, '').slice(-3).padStart(3, '0') : '001'}`;

  const handlePrint = () => {
    window.print();
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 print:p-0 print:bg-white print:static animate-in fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl w-full max-w-4xl max-h-[92vh] my-auto flex flex-col overflow-hidden text-slate-100 print:shadow-none print:border-none print:max-w-none print:max-h-none print:rounded-none"
      >
        
        {/* Top Header Bar */}
        <div className="px-5 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-4 flex-wrap no-print shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center">
              <FileText className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <span>Attestation Annuelle des Dîmes & Contributions</span>
                <span className="text-[10px] bg-amber-500/20 text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-500/30">
                  Année {selectedYear}
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Certificat officiel récapitulatif pour {currentMember.firstName} {currentMember.lastName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition-all shadow-md shadow-amber-500/20 cursor-pointer"
            >
              <Printer className="w-4 h-4 stroke-[2.5]" />
              <span>Imprimer l'Attestation A4</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Year and Member Selector Controls */}
        <div className="p-4 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between gap-3 flex-wrap text-xs no-print shrink-0">
          <div className="flex items-center gap-3">
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Année fiscale</label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono font-bold cursor-pointer"
              >
                {[currentYear, currentYear - 1, currentYear - 2].map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>

            {allMembers.length > 0 && (
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Changer de fidèle</label>
                <select
                  value={selectedMemberId}
                  onChange={(e) => setSelectedMemberId(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white cursor-pointer"
                >
                  {allMembers.map((m) => (
                    <option key={m.id} value={m.id}>{m.firstName} {m.lastName} ({m.matricule})</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="text-right">
            <span className="text-slate-400 text-xs block">Total cumulé versé :</span>
            <span className="text-base font-black text-amber-400 font-mono">
              {totalAmount.toLocaleString('fr-FR')} {config.currency}
            </span>
          </div>
        </div>

        {/* A4 Official Certificate Canvas */}
        <div className="flex-1 min-h-0 overflow-auto p-3 sm:p-8 bg-slate-950 print:p-0 print:bg-white print:m-0">
          <div
            className="bg-white keep-white text-slate-900 p-8 sm:p-10 rounded-2xl shadow-2xl mx-auto print:shadow-none print:p-8 print:m-0 print:w-full print:rounded-none flex flex-col justify-between"
            style={{
              width: '210mm',
              minHeight: '297mm',
              boxSizing: 'border-box',
            }}
          >
            {/* Header with Church Logo & Name */}
            <div>
              <div className="flex items-center justify-between border-b-2 border-amber-600 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border-2 border-amber-600 p-1 flex items-center justify-center">
                    {config.logoUrl ? (
                      <img src={config.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                    ) : (
                      <Cross className="w-8 h-8 text-amber-700 stroke-[2.5]" />
                    )}
                  </div>
                  <div>
                    <h1 className="font-serif font-black text-xl text-slate-900 uppercase tracking-wide">
                      {config.churchName}
                    </h1>
                    <p className="text-xs text-slate-600 font-medium">
                      {config.address} • Tél : {config.phone}
                    </p>
                    <p className="text-[10px] text-amber-800 font-serif italic">
                      « {config.tagline || 'En Christ nous sommes une seule famille'} »
                    </p>
                  </div>
                </div>

                <div className="text-right font-mono text-xs">
                  <span className="font-bold text-slate-900 block">{certificateNumber}</span>
                  <span className="text-slate-500 block text-[10px]">Date : {formatDate(new Date().toISOString())}</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[10px] inline-block mt-1">
                    CERTIFICAT OFFICIEL
                  </span>
                </div>
              </div>

              {/* Title & Scripture */}
              <div className="text-center my-6 space-y-1.5">
                <h2 className="text-base sm:text-lg font-serif font-black tracking-widest text-slate-900 uppercase">
                  ATTESTATION ANNUELLE DES DÎMES & LIBÉRALITÉS CHRÉTIENNES
                </h2>
                <div className="w-24 h-0.5 bg-amber-600 mx-auto"></div>
                <p className="text-xs font-serif italic text-amber-900 max-w-lg mx-auto pt-1">
                  « Apportez à la maison du trésor toutes les dîmes, afin qu'il y ait de la nourriture dans ma maison ; Mettez-moi de la sorte à l'épreuve, dit l'Éternel des armées. » — Malachie 3:10
                </p>
              </div>

              {/* Recipient Details */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 my-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 block">Titulaire de la fiche donateur :</span>
                  <strong className="text-base font-bold text-slate-900 block font-serif">
                    {currentMember.gender === 'F' ? 'Mme / Mlle' : 'M.'} {currentMember.firstName} {currentMember.lastName.toUpperCase()}
                  </strong>
                  <span className="text-slate-600">Matricule membre : <strong className="font-mono">{currentMember.matricule}</strong></span>
                </div>
                <div>
                  <span className="text-slate-500 block">Coordonnées :</span>
                  <span className="text-slate-700 block font-mono">Tél : {currentMember.phone}</span>
                  <span className="text-slate-700 block truncate">Adresse : {currentMember.address}, {currentMember.city}</span>
                  <span className="text-slate-700 block">Cellule : {currentMember.cellGroup}</span>
                </div>
              </div>

              {/* Attestation Text */}
              <p className="text-xs text-slate-700 leading-relaxed text-justify my-3">
                La direction pastorale et le conseil de trésorerie de l'église <strong>{config.churchName}</strong> certifient par la présente que le fidèle susnommé a fidèlement apporté ses dîmes, offrandes et libéralités chrétiennes au cours de l'exercice ecclésial <strong>{selectedYear}</strong> pour un montant total récapitulé ci-après :
              </p>

              {/* Monthly Breakdown Table */}
              <div className="border border-slate-300 rounded-xl overflow-hidden my-4">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 text-slate-700 border-b border-slate-300 font-bold">
                    <tr>
                      <th className="p-2.5">Période / Mois</th>
                      <th className="p-2.5 text-center">Nombre de Versements</th>
                      <th className="p-2.5 text-right">Montant ({config.currency})</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {MONTH_NAMES.map((mName, idx) => (
                      <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'}>
                        <td className="p-2 font-medium">{idx + 1}. {mName} {selectedYear}</td>
                        <td className="p-2 text-center text-slate-600">
                          {monthlyData.receiptCounts[idx] > 0 ? `${monthlyData.receiptCounts[idx]} versement(s)` : '-'}
                        </td>
                        <td className="p-2 text-right font-mono font-semibold">
                          {monthlyData.months[idx] > 0 ? `${monthlyData.months[idx].toLocaleString('fr-FR')} ${config.currency}` : '-'}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-amber-50/80 font-bold border-t-2 border-slate-400 text-slate-900">
                      <td className="p-2.5 uppercase font-serif">TOTAL GÉNÉRAL CUMULÉ ({selectedYear})</td>
                      <td className="p-2.5 text-center font-mono">{memberContributions.length} reçus émis</td>
                      <td className="p-2.5 text-right font-mono text-sm text-amber-900">
                        {totalAmount.toLocaleString('fr-FR')} {config.currency}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bottom Signatures & Seal */}
            <div className="pt-6 border-t-2 border-slate-200 mt-6">
              <div className="grid grid-cols-3 gap-6 text-xs text-center items-end">
                <div>
                  <span className="font-bold text-slate-800 block">Le Trésorier Général</span>
                  <button
                    type="button"
                    onClick={() => setSigSlot('treasurer')}
                    title="Cliquer pour signer ou choisir une signature conservée"
                    className="h-14 w-full flex items-center justify-center italic text-slate-400 text-[11px] cursor-pointer group"
                  >
                    {treasurerSigUrl ? (
                      <img src={treasurerSigUrl} alt="Signature Trésorier" className="max-h-12 max-w-[140px] object-contain" />
                    ) : (
                      <span className="flex items-center gap-1">
                        <span>Signature certifiée</span>
                        <PenTool className="w-3 h-3 text-blue-600 no-print opacity-75 group-hover:opacity-100" />
                      </span>
                    )}
                  </button>
                  <div className="border-t border-slate-400 pt-1 text-[10px] text-slate-600 font-semibold">
                    Direction Financière
                  </div>
                </div>

                <div className="flex flex-col items-center">
                  <div className="flex items-center justify-center gap-2">
                    <img
                      src={treasurerStampUrl}
                      alt="Tampon Trésorerie Générale"
                      className="w-16 h-16 object-contain opacity-90 -rotate-3"
                    />
                    <img
                      src={pastorStampUrl}
                      alt="Sceau Direction Pastorale"
                      className="w-16 h-16 object-contain opacity-90 rotate-2"
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 mt-1">Fait à {config.address || 'Abidjan'}</span>
                </div>

                <div>
                  <span className="font-bold text-slate-800 block">Le Pasteur Titulaire</span>
                  <button
                    type="button"
                    onClick={() => setSigSlot('pastor')}
                    title="Cliquer pour signer ou choisir une signature conservée"
                    className="h-14 w-full flex items-center justify-center italic text-amber-900 text-[12px] font-serif font-bold cursor-pointer group"
                  >
                    {pastorSigUrl ? (
                      <img src={pastorSigUrl} alt="Signature Pasteur" className="max-h-12 max-w-[140px] object-contain" />
                    ) : (
                      <span className="flex items-center gap-1">
                        <span>Pst. {config.leadPastor ? config.leadPastor.split(' ')[0] : 'Abel'}</span>
                        <PenTool className="w-3 h-3 text-amber-700 no-print opacity-75 group-hover:opacity-100" />
                      </span>
                    )}
                  </button>
                  <div className="border-t border-slate-400 pt-1 text-[10px] text-slate-600 font-semibold">
                    {config.leadPastor || 'Pasteur Principal'}
                  </div>
                </div>
              </div>

              <div className="text-center text-[9px] text-slate-400 mt-6 border-t border-slate-200 pt-2">
                Document certifié conforme aux registres de comptabilité de l'église {config.churchName} • Réf : {certificateNumber}
              </div>
            </div>

          </div>
        </div>

      </div>

      <SignatureQuickModal
        isOpen={sigSlot !== null}
        onClose={() => setSigSlot(null)}
        title={sigSlot === 'treasurer' ? 'Signature du Trésorier Général' : 'Signature du Pasteur Titulaire'}
        subtitle="Signez ou sélectionnez une signature conservée pour les attestations annuelles."
        initialSignatureUrl={sigSlot === 'treasurer' ? treasurerSigUrl : pastorSigUrl}
        config={config}
        ownerLabel={sigSlot === 'treasurer' ? 'Le Trésorier Général' : (config.leadPastor || 'Pasteur Titulaire')}
        ownerRole={sigSlot === 'treasurer' ? 'Trésorerie' : 'Direction Pastorale'}
        onApplySignature={(url) => {
          if (sigSlot === 'treasurer') {
            setTreasurerSigUrl(url);
            SignatureService.saveRoleSignature('tresorier', url, {
              collaboratorId: treasurerCollab?.id,
              collaboratorName: treasurerCollab?.name,
              config,
              docSlotKey: 'annual-tithing-treasurer',
            });
          } else if (sigSlot === 'pastor') {
            setPastorSigUrl(url);
            SignatureService.saveRoleSignature('pasteur', url, {
              collaboratorName: config.leadPastor,
              config,
              docSlotKey: 'annual-tithing-pastor',
            });
          }
        }}
      />
    </div>
  );
};
