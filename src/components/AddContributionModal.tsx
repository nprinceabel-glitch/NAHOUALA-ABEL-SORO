import React, { useState, useEffect } from 'react';
import { Contribution, ContributionType, PaymentMethod, Member, ChurchConfig } from '../types';
import { getAllContributionTypes, getAllPaymentMethods } from '../lib/treasuryHelpers';
import { X, HandCoins, Save, AlertCircle, Smartphone, Hash, Edit3 } from 'lucide-react';

interface AddContributionModalProps {
  members: Member[];
  config: ChurchConfig;
  onClose: () => void;
  onSave: (contribData: Omit<Contribution, 'id' | 'receiptNumber'>, editId?: string) => void;
  contributionToEdit?: Contribution | null;
  onOpenManageTypes?: () => void;
}

export const AddContributionModal: React.FC<AddContributionModalProps> = ({
  members,
  config,
  onClose,
  onSave,
  contributionToEdit,
  onOpenManageTypes,
}) => {
  const isEditing = !!contributionToEdit;
  const availableTypes = getAllContributionTypes(config);
  const availableMethods = getAllPaymentMethods(config);

  const [selectedMemberId, setSelectedMemberId] = useState<string>(contributionToEdit?.memberId || '');
  const [customDonorName, setCustomDonorName] = useState<string>(contributionToEdit?.donorName || '');
  const [amount, setAmount] = useState<number | ''>(contributionToEdit?.amount || '');
  const [type, setType] = useState<string>(contributionToEdit?.type || availableTypes[0] || 'Dîme');
  const [paymentMethod, setPaymentMethod] = useState<string>(contributionToEdit?.paymentMethod || availableMethods[0] || 'Orange Money');
  const [paymentAccount, setPaymentAccount] = useState<string>(contributionToEdit?.paymentAccount || '');
  const [transactionRef, setTransactionRef] = useState<string>(contributionToEdit?.transactionRef || '');
  const [date, setDate] = useState<string>(contributionToEdit?.date || new Date().toISOString().split('T')[0]);
  const [serviceOrCulte, setServiceOrCulte] = useState<Contribution['serviceOrCulte']>(
    contributionToEdit?.serviceOrCulte || 'Culte Dominical'
  );
  const [notes, setNotes] = useState<string>(contributionToEdit?.notes || '');
  const [recordedBy, setRecordedBy] = useState<string>(contributionToEdit?.recordedBy || 'Trésorerie Centrale GES-E-PRO');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (contributionToEdit) {
      setSelectedMemberId(contributionToEdit.memberId || '');
      setCustomDonorName(contributionToEdit.donorName || '');
      setAmount(contributionToEdit.amount || '');
      setType(contributionToEdit.type || availableTypes[0] || 'Dîme');
      setPaymentMethod(contributionToEdit.paymentMethod || availableMethods[0] || 'Orange Money');
      setPaymentAccount(contributionToEdit.paymentAccount || '');
      setTransactionRef(contributionToEdit.transactionRef || '');
      setDate(contributionToEdit.date || new Date().toISOString().split('T')[0]);
      setServiceOrCulte(contributionToEdit.serviceOrCulte || 'Culte Dominical');
      setNotes(contributionToEdit.notes || '');
      setRecordedBy(contributionToEdit.recordedBy || 'Trésorerie Centrale GES-E-PRO');
    }
  }, [contributionToEdit]);

  const handleMemberChange = (id: string) => {
    setSelectedMemberId(id);
    if (id) {
      const found = members.find((m) => m.id === id);
      if (found) {
        setCustomDonorName(`${found.firstName} ${found.lastName}`);
      }
    }
  };

  const isMobileMoney = ['Wave', 'Orange Money', 'MTN MoMo', 'Moov Money'].includes(paymentMethod);

  // Filter church accounts corresponding to the selected payment method
  const matchingAccounts = (config.mobileMoneyAccounts || []).filter((acc) => {
    if (!acc.isActive) return false;
    if (paymentMethod === 'Orange Money' && acc.provider === 'Orange Money') return true;
    if (paymentMethod === 'MTN MoMo' && acc.provider === 'MTN MoMo') return true;
    if (paymentMethod === 'Wave' && acc.provider === 'Wave') return true;
    if (paymentMethod === 'Moov Money' && acc.provider === 'Moov Money') return true;
    return false;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) {
      setError('Veuillez saisir un montant supérieur à zéro.');
      return;
    }

    const donorName = customDonorName.trim() || 'Donateur Anonyme';

    const payload: Omit<Contribution, 'id' | 'receiptNumber'> = {
      memberId: selectedMemberId || undefined,
      donorName,
      amount: Number(amount),
      currency: config.currency,
      type,
      paymentMethod,
      paymentAccount: paymentAccount.trim() || undefined,
      transactionRef: transactionRef.trim() || undefined,
      date,
      serviceOrCulte,
      notes: notes.trim() || undefined,
      status: 'validé',
      recordedBy: recordedBy.trim() || 'Trésorerie GES-E-PRO',
    };

    onSave(payload, contributionToEdit?.id);
    onClose();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div 
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div 
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
              <HandCoins className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold font-serif">
                {isEditing ? 'Modifier l\'Entrée de Trésorerie' : 'Enregistrer en Trésorerie (Entrée)'}
              </h2>
              <p className="text-xs text-slate-400">Dîme, offrande, don Orange Money, MTN MoMo, Wave ou Espèces</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="m-5 mb-0 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 shrink-0">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 text-xs overflow-y-auto flex-1 min-h-0">
          {/* Donateur selection */}
          <div className="space-y-1.5">
            <label className="block font-semibold text-slate-700">
              Associer à un Membre de l'Église (Optionnel)
            </label>
            <select
              value={selectedMemberId}
              onChange={(e) => handleMemberChange(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
            >
              <option value="">-- Donateur externe ou anonyme / corbeille --</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.firstName} {m.lastName} ({m.matricule}) - {m.department}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Nom sur le Reçu <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={customDonorName}
              onChange={(e) => setCustomDonorName(e.target.value)}
              placeholder="Ex: Jean-Marc Diallo ou Donateur Anonyme"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
            />
          </div>

          {/* Montant & Devise */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Montant ({config.currency}) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                required
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value === '' ? '' : Number(e.target.value))}
                placeholder="Ex: 50000"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-semibold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
              />
            </div>
          </div>

          {/* Type & Mode */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block font-semibold text-slate-700">Type de Recette</label>
                {onOpenManageTypes && (
                  <button
                    type="button"
                    onClick={onOpenManageTypes}
                    className="text-[10px] text-amber-600 hover:underline font-semibold cursor-pointer"
                  >
                    + Gérer
                  </button>
                )}
              </div>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50 font-medium"
              >
                {availableTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block font-semibold text-slate-700">Mode de Règlement</label>
                {onOpenManageTypes && (
                  <button
                    type="button"
                    onClick={onOpenManageTypes}
                    className="text-[10px] text-amber-600 hover:underline font-semibold cursor-pointer"
                  >
                    + Gérer
                  </button>
                )}
              </div>
              <select
                value={paymentMethod}
                onChange={(e) => {
                  const val = e.target.value;
                  setPaymentMethod(val);
                  // Automatically default the account to the matching configured account if available
                  const match = (config.mobileMoneyAccounts || []).find((a) => a.isActive && a.provider === val);
                  if (match) {
                    setPaymentAccount(`${match.provider} (${match.phoneOrCode})`);
                  } else {
                    setPaymentAccount('');
                  }
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50 font-medium"
              >
                {availableMethods.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Conditional Mobile Money Account & Transaction Reference */}
          {isMobileMoney && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-3 animate-in fade-in duration-150">
              <div className="flex items-center gap-1.5 font-bold text-amber-950 text-xs">
                <Smartphone className="w-4 h-4 text-amber-600" />
                <span>Détails Mobile Money ({paymentMethod})</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Compte Église Récepteur
                  </label>
                  {matchingAccounts.length > 0 ? (
                    <select
                      value={paymentAccount}
                      onChange={(e) => setPaymentAccount(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                    >
                      <option value="">Sélectionner un compte configuré...</option>
                      {matchingAccounts.map((acc) => (
                        <option key={acc.id} value={`${acc.provider} (${acc.phoneOrCode})`}>
                          {acc.phoneOrCode} - {acc.accountHolder}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={paymentAccount}
                      onChange={(e) => setPaymentAccount(e.target.value)}
                      placeholder="Ex: Numéro récepteur ou compte église"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                    />
                  )}
                  {matchingAccounts.length === 0 && (
                    <span className="text-[10px] text-amber-800 mt-0.5 block">
                      Astuce : configurez ce numéro dans les Paramètres pour qu'il s'affiche automatiquement.
                    </span>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <Hash className="w-3 h-3 text-slate-500" />
                    <span>N° Transaction / SMS Opérateur</span>
                  </label>
                  <input
                    type="text"
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                    placeholder="Ex: CI240913.1420.A01234"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-[11px] bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Culte / Événement */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Culte / Réunion de Collecte</label>
            <select
              value={serviceOrCulte}
              onChange={(e) => setServiceOrCulte(e.target.value as any)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
            >
              <option value="Culte Dominical">Culte Dominical</option>
              <option value="Prière & Délivrance">Prière & Délivrance (Mercredi)</option>
              <option value="Veillée">Veillée de Prière & Impact</option>
              <option value="Réunion de Semaine">Réunion de Semaine</option>
              <option value="Autre">Autre / Don Direct à distance</option>
            </select>
          </div>

          {/* Notes */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Remarques ou Intention particulière
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Action de grâce pour promotion, Dîme du mois..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
            />
          </div>

          {/* Buttons */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition-all shadow-md flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>Valider & Générer le Reçu</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
