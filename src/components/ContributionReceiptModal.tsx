import React, { useState, useMemo } from 'react';
import { Contribution, ChurchConfig, Member } from '../types';
import { formatCurrency, formatDate } from '../lib/formatters';
import { X, Printer, Cross, CheckCircle, Smartphone, PenTool } from 'lucide-react';
import { SignatureQuickModal } from './SignatureQuickModal';
import { SignatureService } from '../services/signatureService';
import { StorageService } from '../services/storage';

interface ContributionReceiptModalProps {
  contribution: Contribution;
  config: ChurchConfig;
  onClose: () => void;
  onUpdateMember?: (updated: Member) => void;
}

export const ContributionReceiptModal: React.FC<ContributionReceiptModalProps> = ({
  contribution,
  config,
  onClose,
  onUpdateMember,
}) => {
  const donorMember = useMemo(() => {
    if (!contribution.memberId) return null;
    return StorageService.getMembers().find((m) => m.id === contribution.memberId) || null;
  }, [contribution.memberId]);

  const treasurerCollab = useMemo(
    () => SignatureService.resolveCollaboratorForRole('tresorier', contribution.recordedBy),
    [contribution.recordedBy]
  );

  const [treasurerSigUrl, setTreasurerSigUrl] = useState<string | undefined>(() =>
    SignatureService.resolveRoleSignature('tresorier', config, contribution.recordedBy, 'receipt-treasurer')
  );
  const [donorSigUrl, setDonorSigUrl] = useState<string | undefined>(() =>
    donorMember?.signatureUrl || SignatureService.getDocumentSlotSignature(`receipt-donor-${contribution.id}`)
  );
  const [sigSlot, setSigSlot] = useState<'treasurer' | 'donor' | null>(null);

  const treasurerStampUrl = useMemo(
    () =>
      SignatureService.resolveRoleStamp('tresorier', config, {
        collaboratorId: treasurerCollab?.id,
        collaboratorName: treasurerCollab?.name || contribution.recordedBy,
      }),
    [config, treasurerCollab, contribution.recordedBy]
  );

  const handlePrint = () => {
    window.print();
  };

  const activeMobileMoney = (config.mobileMoneyAccounts || []).filter((a) => a.isActive);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 my-auto"
      >
        {/* Controls */}
        <div className="bg-slate-900 px-4 sm:px-5 py-3 text-white flex items-center justify-between no-print shrink-0">
          <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">
            Reçu de Trésorerie Église MIDF
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimer</span>
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Receipt Paper */}
        <div className="p-3 sm:p-6 bg-slate-50 dark:bg-slate-950 print:bg-white print:p-2 text-slate-800 overflow-y-auto min-h-0 flex-1">
          <div 
            id="midf-printable-receipt"
            className="bg-white keep-white text-slate-900 p-6 sm:p-8 rounded-2xl border-2 border-slate-300 shadow-sm print:shadow-none print:border-slate-800 relative space-y-5"
          >
            {/* Header with church logo */}
            <div className="flex flex-col sm:flex-row items-center justify-between pb-4 border-b-2 border-amber-500/80 gap-4 text-center sm:text-left">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-xl bg-white border border-slate-200 p-1 flex items-center justify-center shadow-xs overflow-hidden shrink-0">
                  {config.logoUrl ? (
                    <img
                      src={config.logoUrl}
                      alt={config.acronym}
                      className="w-full h-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full rounded-lg bg-amber-600 text-white flex items-center justify-center">
                      <Cross className="w-7 h-7 stroke-[2.5]" />
                    </div>
                  )}
                </div>
                <div>
                  <h2 className="font-serif font-black text-lg text-slate-900 tracking-tight">
                    {config.acronym}
                  </h2>
                  <p className="text-[11px] font-bold text-amber-900 uppercase">
                    {config.churchName}
                  </p>
                  <p className="text-[10px] text-slate-500">{config.address} • {config.phone}</p>
                  {config.legalRegistrationNumber && (
                    <p className="text-[9px] font-semibold text-slate-600 mt-0.5">
                      Agrément / Récépissé : <span className="font-mono text-slate-800">{config.legalRegistrationNumber}</span>
                      {config.officialJournalNumber && <span> • {config.officialJournalNumber}</span>}
                    </p>
                  )}
                </div>
              </div>

              <div className="text-right sm:text-right">
                <span className="inline-block px-3 py-1 bg-amber-50 border border-amber-300 text-amber-900 rounded-md font-mono font-bold text-xs">
                  {contribution.receiptNumber}
                </span>
                <p className="text-[11px] text-slate-500 mt-1">Date: {formatDate(contribution.date)}</p>
              </div>
            </div>

            {/* Scripture Verse */}
            <div className="p-2.5 bg-amber-50/50 rounded-xl border border-amber-200/60 text-center text-xs text-amber-900 italic font-serif">
              « Que chacun donne comme il l'a résolu en son cœur, sans tristesse ni contrainte; car Dieu aime celui qui donne avec joie. »
              <span className="block not-italic font-sans text-[10px] font-bold mt-0.5 text-amber-800">— 2 Corinthiens 9:7</span>
            </div>

            {/* Receipt Title */}
            <div className="text-center">
              <h3 className="text-base font-black uppercase tracking-wider text-slate-900 font-serif">
                Reçu de Contribution Ecclésiale
              </h3>
              <p className="text-xs text-slate-500">Justificatif de libéralité, dîme et offrande</p>
            </div>

            {/* Details Table */}
            <div className="rounded-xl border border-slate-200 overflow-hidden text-xs">
              <div className="grid grid-cols-3 p-3 bg-slate-50 border-b border-slate-200">
                <span className="text-slate-500 font-medium">Reçu de :</span>
                <span className="col-span-2 font-bold text-slate-900 text-sm">
                  {contribution.donorName}
                </span>
              </div>

              <div className="grid grid-cols-3 p-3 border-b border-slate-200">
                <span className="text-slate-500 font-medium">Nature du don :</span>
                <span className="col-span-2 font-semibold text-slate-800">
                  {contribution.type}
                </span>
              </div>

              <div className="grid grid-cols-3 p-3 bg-slate-50 border-b border-slate-200">
                <span className="text-slate-500 font-medium">Culte / Réunion :</span>
                <span className="col-span-2 text-slate-800">{contribution.serviceOrCulte}</span>
              </div>

              <div className="grid grid-cols-3 p-3 border-b border-slate-200">
                <span className="text-slate-500 font-medium">Mode de règlement :</span>
                <div className="col-span-2 space-y-0.5">
                  <span className="font-semibold text-slate-800">
                    {contribution.paymentMethod}
                  </span>
                  {contribution.paymentAccount && (
                    <span className="block text-[11px] text-slate-500">
                      Vers compte église : <strong>{contribution.paymentAccount}</strong>
                    </span>
                  )}
                  {contribution.transactionRef && (
                    <span className="block text-[11px] font-mono text-emerald-800 font-medium">
                      Réf. Transaction : {contribution.transactionRef}
                    </span>
                  )}
                </div>
              </div>

              {contribution.notes && (
                <div className="grid grid-cols-3 p-3 bg-slate-50 border-b border-slate-200">
                  <span className="text-slate-500 font-medium">Annotation :</span>
                  <span className="col-span-2 italic text-slate-600">{contribution.notes}</span>
                </div>
              )}

              <div className="grid grid-cols-3 p-4 bg-emerald-50">
                <span className="text-emerald-900 font-bold text-sm">Montant Versé :</span>
                <span className="col-span-2 font-black text-emerald-800 text-xl font-serif">
                  {formatCurrency(contribution.amount, contribution.currency)}
                </span>
              </div>
            </div>

            {/* Mobile Money Notice for donors who wish to pay via Orange / MTN / Wave */}
            {activeMobileMoney.length > 0 && (
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[10px] text-slate-600 space-y-1.5">
                <div className="font-bold text-slate-800 flex items-center gap-1">
                  <Smartphone className="w-3.5 h-3.5 text-amber-600" />
                  <span>Comptes Mobile Money officiels MIDF pour vos dons & dîmes à distance :</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {activeMobileMoney.map((acc) => (
                    <div key={acc.id} className="flex items-center gap-1.5 font-mono text-[10px] bg-white px-2 py-1 rounded border border-slate-200">
                      <strong className="font-sans text-amber-900">{acc.provider}:</strong> {acc.phoneOrCode} ({acc.accountHolder})
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Signatures & Seal */}
            <div className="pt-3 border-t border-slate-200 grid grid-cols-3 gap-4 items-end text-xs">
              <div className="space-y-1">
                <span className="text-slate-400 text-[10px] block">Enregistré par :</span>
                <span className="font-semibold text-slate-800 block">{contribution.recordedBy}</span>
                <button
                  type="button"
                  onClick={() => setSigSlot('treasurer')}
                  title="Cliquer pour apposer la signature du Trésorier"
                  className="h-11 w-full border-b border-dashed border-slate-300 flex items-center justify-start cursor-pointer"
                >
                  {treasurerSigUrl ? (
                    <img src={treasurerSigUrl} alt="Signature Trésorerie" className="max-h-10 max-w-[120px] object-contain" />
                  ) : (
                    <span className="no-print text-[10px] text-blue-700 font-semibold flex items-center gap-1">
                      <PenTool className="w-3 h-3" />
                      <span>Signer Trésorerie</span>
                    </span>
                  )}
                </button>
                <div className="flex items-center gap-1 text-teal-700 text-[11px]">
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>Contribution Validée</span>
                </div>
              </div>

              <div className="space-y-1 text-center">
                <span className="text-slate-400 text-[10px] block">Signature du Donateur :</span>
                <button
                  type="button"
                  onClick={() => setSigSlot('donor')}
                  title="Cliquer pour signer ou utiliser la signature conservée du donateur"
                  className="h-11 w-full border-b border-dashed border-slate-300 flex items-center justify-center cursor-pointer"
                >
                  {donorSigUrl ? (
                    <img src={donorSigUrl} alt="Signature Donateur" className="max-h-10 max-w-[120px] object-contain" />
                  ) : (
                    <span className="no-print text-[10px] text-slate-500 hover:text-blue-700 font-semibold flex items-center gap-1">
                      <PenTool className="w-3 h-3" />
                      <span>Signer (Option)</span>
                    </span>
                  )}
                </button>
                <span className="text-[10px] text-slate-500 block truncate">{contribution.donorName}</span>
              </div>

              <div className="text-center space-y-1 flex flex-col items-center">
                <span className="text-slate-400 text-[10px] block">Cachet de la Trésorerie :</span>
                <img
                  src={treasurerStampUrl}
                  alt="Cachet Trésorerie Générale"
                  className="w-20 h-20 object-contain opacity-90 -rotate-3"
                />
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tight">
                  {formatDate(contribution.date)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 no-print shrink-0">
          <span>Que le Seigneur multiplie votre semence et bénisse vos greniers.</span>
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold cursor-pointer"
          >
            Fermer
          </button>
        </div>
      </div>

      <SignatureQuickModal
        isOpen={sigSlot !== null}
        onClose={() => setSigSlot(null)}
        title={sigSlot === 'treasurer' ? 'Signature du Trésorier / Enregistreur' : `Signature de ${contribution.donorName}`}
        subtitle="La signature sera conservée pour ce reçu et les futurs documents."
        initialSignatureUrl={sigSlot === 'treasurer' ? treasurerSigUrl : donorSigUrl}
        member={sigSlot === 'donor' ? donorMember : null}
        config={config}
        ownerLabel={sigSlot === 'treasurer' ? contribution.recordedBy : contribution.donorName}
        ownerRole={sigSlot === 'treasurer' ? 'Trésorerie' : 'Donateur'}
        onApplySignature={(url) => {
          if (sigSlot === 'treasurer') {
            setTreasurerSigUrl(url);
            SignatureService.saveRoleSignature('tresorier', url, {
              collaboratorId: treasurerCollab?.id,
              collaboratorName: treasurerCollab?.name || contribution.recordedBy,
              config,
              docSlotKey: 'receipt-treasurer',
            });
          } else if (sigSlot === 'donor') {
            setDonorSigUrl(url);
            SignatureService.setDocumentSlotSignature(`receipt-donor-${contribution.id}`, url);
            if (donorMember) {
              const updatedDonor: Member = {
                ...donorMember,
                signatureUrl: url,
                signatureUpdatedAt: url ? new Date().toISOString() : undefined,
              };
              StorageService.updateMember(updatedDonor);
              onUpdateMember?.(updatedDonor);
            }
          }
        }}
      />
    </div>
  );
};
