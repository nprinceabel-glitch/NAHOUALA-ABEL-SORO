import React, { useState, useEffect } from 'react';
import { ChurchExpense, ExpenseCategory, PaymentMethod, ChurchConfig } from '../types';
import { getAllExpenseCategories, getAllPaymentMethods } from '../lib/treasuryHelpers';
import {
  X,
  Plus,
  Edit,
  DollarSign,
  Calendar,
  CreditCard,
  Building,
  User,
  FileText,
  Tag,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

interface AddEditExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveExpense: (expense: ChurchExpense) => void;
  expenseToEdit?: ChurchExpense | null;
  config: ChurchConfig;
  onOpenManageTypes?: () => void;
}

export const AddEditExpenseModal: React.FC<AddEditExpenseModalProps> = ({
  isOpen,
  onClose,
  onSaveExpense,
  expenseToEdit,
  config,
  onOpenManageTypes,
}) => {
  const isEditing = !!expenseToEdit;
  const availableCategories = getAllExpenseCategories(config);
  const availableMethods = getAllPaymentMethods(config);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(availableCategories[0] || 'Factures Électricité, Eau & Internet');
  const [amount, setAmount] = useState<string>('');
  const [date, setDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState<string>(availableMethods[0] || 'Espèces');
  const [paymentAccount, setPaymentAccount] = useState<string>('');
  const [beneficiary, setBeneficiary] = useState<string>('');
  const [receiptRef, setReceiptRef] = useState<string>('');
  const [serviceOrOccasion, setServiceOrOccasion] = useState<string>('Charges Fixes Mensuelles');
  const [recordedBy, setRecordedBy] = useState<string>('Trésorerie');
  const [approvedBy, setApprovedBy] = useState<string>(config.leadPastor || '');
  const [status, setStatus] = useState<'payé' | 'en_attente'>('payé');
  const [notes, setNotes] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (expenseToEdit) {
      setTitle(expenseToEdit.title);
      setCategory(expenseToEdit.category);
      setAmount(expenseToEdit.amount.toString());
      setDate(expenseToEdit.date);
      setPaymentMethod(expenseToEdit.paymentMethod);
      setPaymentAccount(expenseToEdit.paymentAccount || '');
      setBeneficiary(expenseToEdit.beneficiary || '');
      setReceiptRef(expenseToEdit.receiptRef || '');
      setServiceOrOccasion(expenseToEdit.serviceOrOccasion || '');
      setRecordedBy(expenseToEdit.recordedBy);
      setApprovedBy(expenseToEdit.approvedBy || config.leadPastor || '');
      setStatus(expenseToEdit.status);
      setNotes(expenseToEdit.notes || '');
      setError(null);
    } else {
      setTitle('');
      setCategory(availableCategories[0] || 'Factures Électricité, Eau & Internet');
      setAmount('');
      setDate(new Date().toISOString().slice(0, 10));
      setPaymentMethod(availableMethods[0] || 'Espèces');
      setPaymentAccount('');
      setBeneficiary('');
      setReceiptRef('');
      setServiceOrOccasion('Charges Fixes Mensuelles');
      setRecordedBy('Trésorerie');
      setApprovedBy(config.leadPastor || '');
      setStatus('payé');
      setNotes('');
      setError(null);
    }
  }, [expenseToEdit, isOpen, config.leadPastor]);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);

    if (!title.trim()) {
      setError('Veuillez indiquer le libellé ou motif de la dépense.');
      return;
    }
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Veuillez saisir un montant valide supérieur à 0.');
      return;
    }
    if (!date) {
      setError('Veuillez sélectionner la date du règlement.');
      return;
    }

    const expensePayload: ChurchExpense = {
      id: expenseToEdit ? expenseToEdit.id : `exp-${Date.now()}`,
      expenseNumber: expenseToEdit
        ? expenseToEdit.expenseNumber
        : `DEP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      title: title.trim(),
      category,
      amount: parsedAmount,
      currency: config.currency,
      date,
      paymentMethod,
      paymentAccount: paymentAccount.trim() || undefined,
      beneficiary: beneficiary.trim() || undefined,
      receiptRef: receiptRef.trim() || undefined,
      serviceOrOccasion: serviceOrOccasion.trim() || undefined,
      recordedBy: recordedBy.trim() || 'Trésorerie',
      approvedBy: approvedBy.trim() || undefined,
      status,
      notes: notes.trim() || undefined,
    };

    onSaveExpense(expensePayload);
    onClose();
  };

  return (
    <div 
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-rose-950 via-slate-900 to-rose-900 px-6 py-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center border border-rose-500/30">
              {isEditing ? <Edit className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                {isEditing ? 'Modifier la Dépense de l\'Église' : 'Enregistrer une Dépense (Sortie)'}
                {isEditing && (
                  <span className="text-xs bg-rose-500/30 text-rose-200 px-2 py-0.5 rounded font-mono">
                    {expenseToEdit.expenseNumber}
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-300">
                {isEditing 
                  ? 'Mettez à jour le montant, le motif ou le bénéficiaire de cette dépense' 
                  : 'Saisie comptable des charges, achats, soutiens pastoraux et aides'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1 min-h-0 text-xs">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Row 1: Motif / Titre */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Motif / Libellé de la Dépense <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Facture CIE Électricité, Loyer Temple, Achat câbles XLR, Aide sociale..."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                required
              />
            </div>
          </div>

          {/* Row 2: Catégorie & Montant */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Catégorie de Dépense <span className="text-rose-500">*</span>
                </label>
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
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              >
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Montant ({config.currency}) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Ex: 50000"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-3 pr-14 py-2 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                  required
                />
                <span className="absolute right-3 top-2 text-xs font-bold text-slate-400">
                  {config.currency}
                </span>
              </div>
            </div>
          </div>

          {/* Row 3: Date & Moyen de paiement */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Date de Décaissement <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Moyen de Paiement <span className="text-rose-500">*</span>
                </label>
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
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              >
                {availableMethods.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 4: Bénéficiaire & N° de Pièce Justificative */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Bénéficiaire / Fournisseur
              </label>
              <input
                type="text"
                value={beneficiary}
                onChange={(e) => setBeneficiary(e.target.value)}
                placeholder="Ex: Société CIE, Bailleur, Évangéliste, Frère Paul..."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                N° Pièce / Facture / Bon de Caisse
              </label>
              <input
                type="text"
                value={receiptRef}
                onChange={(e) => setReceiptRef(e.target.value)}
                placeholder="Ex: FACT-2024-001, BON-042, TICKET-771"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              />
            </div>
          </div>

          {/* Row 5: Occasion & Statut */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Cadre / Occasion liée
              </label>
              <input
                type="text"
                value={serviceOrOccasion}
                onChange={(e) => setServiceOrOccasion(e.target.value)}
                placeholder="Ex: Culte Dominical, Veillée, Charges Fixes Mensuelles..."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Statut du Règlement
              </label>
              <div className="flex gap-2">
                <label className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                  status === 'payé' 
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-xs' 
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}>
                  <input
                    type="radio"
                    name="expense-status"
                    checked={status === 'payé'}
                    onChange={() => setStatus('payé')}
                    className="sr-only"
                  />
                  <span>✓ Payé / Réglé</span>
                </label>

                <label className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                  status === 'en_attente' 
                    ? 'bg-amber-50 border-amber-300 text-amber-800 shadow-xs' 
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}>
                  <input
                    type="radio"
                    name="expense-status"
                    checked={status === 'en_attente'}
                    onChange={() => setStatus('en_attente')}
                    className="sr-only"
                  />
                  <span>⏳ En Attente</span>
                </label>
              </div>
            </div>
          </div>

          {/* Row 6: Enregistré par & Validé par */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Enregistré par
              </label>
              <input
                type="text"
                value={recordedBy}
                onChange={(e) => setRecordedBy(e.target.value)}
                placeholder="Ex: Trésorerie Centrale, Diacre..."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Autorisé / Validé par
              </label>
              <input
                type="text"
                value={approvedBy}
                onChange={(e) => setApprovedBy(e.target.value)}
                placeholder="Ex: Pasteur Principal, Trésorier Général..."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              />
            </div>
          </div>

          {/* Row 7: Notes & Justificatifs */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Notes & Commentaires
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Détails complémentaires, observations pour le rapport financier..."
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
            />
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors shadow-sm flex items-center gap-1.5"
            >
              {isEditing ? <CheckCircle2 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{isEditing ? 'Enregistrer les Modifications' : 'Valider la Dépense'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
