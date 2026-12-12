import React, { useState } from 'react';
import { ChurchConfig } from '../types';
import { 
  DEFAULT_CONTRIBUTION_TYPES, 
  DEFAULT_EXPENSE_CATEGORIES, 
  DEFAULT_PAYMENT_METHODS,
  getAllContributionTypes,
  getAllExpenseCategories,
  getAllPaymentMethods
} from '../lib/treasuryHelpers';
import { 
  X, 
  Plus, 
  Trash2, 
  Edit3, 
  Check, 
  HandCoins, 
  CreditCard, 
  Tag, 
  Layers, 
  RotateCcw,
  Sparkles 
} from 'lucide-react';

interface ManageTreasuryTypesModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ChurchConfig;
  onSaveConfig: (updatedConfig: ChurchConfig) => void;
  defaultTab?: 'contributions' | 'expenses' | 'payment_methods';
}

export const ManageTreasuryTypesModal: React.FC<ManageTreasuryTypesModalProps> = ({
  isOpen,
  onClose,
  config,
  onSaveConfig,
  defaultTab = 'contributions',
}) => {
  const [activeTab, setActiveTab] = useState<'contributions' | 'expenses' | 'payment_methods'>(defaultTab);

  // Lists
  const [customContribTypes, setCustomContribTypes] = useState<string[]>(config.customContributionTypes || []);
  const [customExpenseCats, setCustomExpenseCats] = useState<string[]>(config.customExpenseCategories || []);
  const [customPaymentMethods, setCustomPaymentMethods] = useState<string[]>(config.customPaymentMethods || []);

  // New item inputs
  const [newContribInput, setNewContribInput] = useState('');
  const [newExpenseInput, setNewExpenseInput] = useState('');
  const [newPaymentInput, setNewPaymentInput] = useState('');

  // Editing state
  const [editingItem, setEditingItem] = useState<{ tab: string; oldVal: string; newVal: string } | null>(null);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleAddContribType = (e: React.FormEvent) => {
    e.preventDefault();
    const val = newContribInput.trim();
    if (!val) return;
    const all = getAllContributionTypes({ ...config, customContributionTypes: customContribTypes });
    if (all.map((s) => s.toLowerCase()).includes(val.toLowerCase())) {
      alert('Ce type d\'entrée existe déjà.');
      return;
    }
    const updated = [...customContribTypes, val];
    setCustomContribTypes(updated);
    setNewContribInput('');
    onSaveConfig({ ...config, customContributionTypes: updated });
  };

  const handleAddExpenseCat = (e: React.FormEvent) => {
    e.preventDefault();
    const val = newExpenseInput.trim();
    if (!val) return;
    const all = getAllExpenseCategories({ ...config, customExpenseCategories: customExpenseCats });
    if (all.map((s) => s.toLowerCase()).includes(val.toLowerCase())) {
      alert('Cette catégorie de dépense existe déjà.');
      return;
    }
    const updated = [...customExpenseCats, val];
    setCustomExpenseCats(updated);
    setNewExpenseInput('');
    onSaveConfig({ ...config, customExpenseCategories: updated });
  };

  const handleAddPaymentMethod = (e: React.FormEvent) => {
    e.preventDefault();
    const val = newPaymentInput.trim();
    if (!val) return;
    const all = getAllPaymentMethods({ ...config, customPaymentMethods: customPaymentMethods });
    if (all.map((s) => s.toLowerCase()).includes(val.toLowerCase())) {
      alert('Ce mode de paiement existe déjà.');
      return;
    }
    const updated = [...customPaymentMethods, val];
    setCustomPaymentMethods(updated);
    setNewPaymentInput('');
    onSaveConfig({ ...config, customPaymentMethods: updated });
  };

  const handleDeleteItem = (tab: 'contributions' | 'expenses' | 'payment_methods', item: string) => {
    if (tab === 'contributions') {
      const updated = customContribTypes.filter((x) => x !== item);
      setCustomContribTypes(updated);
      onSaveConfig({ ...config, customContributionTypes: updated });
    } else if (tab === 'expenses') {
      const updated = customExpenseCats.filter((x) => x !== item);
      setCustomExpenseCats(updated);
      onSaveConfig({ ...config, customExpenseCategories: updated });
    } else {
      const updated = customPaymentMethods.filter((x) => x !== item);
      setCustomPaymentMethods(updated);
      onSaveConfig({ ...config, customPaymentMethods: updated });
    }
  };

  const handleSaveEdit = () => {
    if (!editingItem) return;
    const { tab, oldVal, newVal } = editingItem;
    const trimmed = newVal.trim();
    if (!trimmed || trimmed === oldVal) {
      setEditingItem(null);
      return;
    }

    if (tab === 'contributions') {
      const updated = customContribTypes.map((x) => (x === oldVal ? trimmed : x));
      setCustomContribTypes(updated);
      onSaveConfig({ ...config, customContributionTypes: updated });
    } else if (tab === 'expenses') {
      const updated = customExpenseCats.map((x) => (x === oldVal ? trimmed : x));
      setCustomExpenseCats(updated);
      onSaveConfig({ ...config, customExpenseCategories: updated });
    } else {
      const updated = customPaymentMethods.map((x) => (x === oldVal ? trimmed : x));
      setCustomPaymentMethods(updated);
      onSaveConfig({ ...config, customPaymentMethods: updated });
    }
    setEditingItem(null);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto"
    >
      <div 
        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl max-h-[92vh] my-auto flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 bg-linear-to-r from-amber-600 to-amber-700 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center backdrop-blur-xs text-white">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base">Configuration des Types & Modes de Trésorerie</h3>
              <p className="text-xs text-amber-100 mt-0.5">
                Créer et personnaliser les entrées, dépenses et règlements
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-4 pt-2 shrink-0 overflow-x-auto">
          <button
            onClick={() => setActiveTab('contributions')}
            className={`flex-1 py-2.5 px-3 text-xs font-bold border-b-2 flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'contributions'
                ? 'border-amber-600 text-amber-700 bg-white rounded-t-lg shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <HandCoins className="w-4 h-4" />
            <span>1. Types d'Entrées / Recettes</span>
          </button>
          <button
            onClick={() => setActiveTab('expenses')}
            className={`flex-1 py-2.5 px-3 text-xs font-bold border-b-2 flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'expenses'
                ? 'border-amber-600 text-amber-700 bg-white rounded-t-lg shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Tag className="w-4 h-4" />
            <span>2. Catégories de Dépenses</span>
          </button>
          <button
            onClick={() => setActiveTab('payment_methods')}
            className={`flex-1 py-2.5 px-3 text-xs font-bold border-b-2 flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'payment_methods'
                ? 'border-amber-600 text-amber-700 bg-white rounded-t-lg shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>3. Modes de Règlement</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1 min-h-0">
          {/* TAB 1: TYPES D'ENTRÉES */}
          {activeTab === 'contributions' && (
            <div className="space-y-4">
              {/* Form to add */}
              <form onSubmit={handleAddContribType} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Ex: Action de Grâce, Offrande Prophétique, Souscription..."
                  value={newContribInput}
                  onChange={(e) => setNewContribInput(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Ajouter</span>
                </button>
              </form>

              {/* Items List */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                  Types d'entrées disponibles dans l'église :
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {/* Default types */}
                  {DEFAULT_CONTRIBUTION_TYPES.map((t) => (
                    <div 
                      key={`def-${t}`} 
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs text-slate-700"
                    >
                      <span className="font-medium">{t}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 font-mono">Standard</span>
                    </div>
                  ))}

                  {/* Custom types */}
                  {customContribTypes.map((t) => (
                    <div 
                      key={`custom-${t}`} 
                      className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between text-xs text-amber-900"
                    >
                      {editingItem && editingItem.tab === 'contributions' && editingItem.oldVal === t ? (
                        <div className="flex items-center gap-1.5 w-full">
                          <input
                            type="text"
                            value={editingItem.newVal}
                            onChange={(e) => setEditingItem({ ...editingItem, newVal: e.target.value })}
                            className="flex-1 px-2 py-1 bg-white border border-amber-400 rounded-lg text-xs"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={handleSaveEdit}
                            className="p-1 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingItem(null)}
                            className="p-1 bg-slate-300 text-slate-700 rounded-lg hover:bg-slate-400 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-1.5 truncate">
                            <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span className="font-semibold truncate">{t}</span>
                            <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-amber-200 text-amber-800">Personnalisé</span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => setEditingItem({ tab: 'contributions', oldVal: t, newVal: t })}
                              className="p-1 text-slate-500 hover:text-amber-700 hover:bg-amber-100 rounded-lg transition-colors cursor-pointer"
                              title="Modifier"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteItem('contributions', t)}
                              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Supprimer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CATÉGORIES DE DÉPENSES */}
          {activeTab === 'expenses' && (
            <div className="space-y-4">
              <form onSubmit={handleAddExpenseCat} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Ex: Évangélisation de Rue, Matériel de diffusion, Carburant groupe..."
                  value={newExpenseInput}
                  onChange={(e) => setNewExpenseInput(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Ajouter</span>
                </button>
              </form>

              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                  Catégories de dépenses de l'Église :
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {DEFAULT_EXPENSE_CATEGORIES.map((cat) => (
                    <div 
                      key={`def-exp-${cat}`} 
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs text-slate-700"
                    >
                      <span className="font-medium truncate">{cat}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 font-mono shrink-0 ml-1">Standard</span>
                    </div>
                  ))}

                  {customExpenseCats.map((cat) => (
                    <div 
                      key={`custom-exp-${cat}`} 
                      className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between text-xs text-amber-900"
                    >
                      {editingItem && editingItem.tab === 'expenses' && editingItem.oldVal === cat ? (
                        <div className="flex items-center gap-1.5 w-full">
                          <input
                            type="text"
                            value={editingItem.newVal}
                            onChange={(e) => setEditingItem({ ...editingItem, newVal: e.target.value })}
                            className="flex-1 px-2 py-1 bg-white border border-amber-400 rounded-lg text-xs"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={handleSaveEdit}
                            className="p-1 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingItem(null)}
                            className="p-1 bg-slate-300 text-slate-700 rounded-lg hover:bg-slate-400 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-1.5 truncate">
                            <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span className="font-semibold truncate">{cat}</span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0 ml-1">
                            <button
                              type="button"
                              onClick={() => setEditingItem({ tab: 'expenses', oldVal: cat, newVal: cat })}
                              className="p-1 text-slate-500 hover:text-amber-700 hover:bg-amber-100 rounded-lg cursor-pointer"
                              title="Modifier"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteItem('expenses', cat)}
                              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                              title="Supprimer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: MODES DE RÈGLEMENT */}
          {activeTab === 'payment_methods' && (
            <div className="space-y-4">
              <form onSubmit={handleAddPaymentMethod} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Ex: Djamo, TrésorPay, MoneyGram, Western Union..."
                  value={newPaymentInput}
                  onChange={(e) => setNewPaymentInput(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Ajouter</span>
                </button>
              </form>

              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                  Modes de paiement enregistrés :
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {DEFAULT_PAYMENT_METHODS.map((pm) => (
                    <div 
                      key={`def-pm-${pm}`} 
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs text-slate-700"
                    >
                      <span className="font-medium">{pm}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 font-mono">Standard</span>
                    </div>
                  ))}

                  {customPaymentMethods.map((pm) => (
                    <div 
                      key={`custom-pm-${pm}`} 
                      className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between text-xs text-amber-900"
                    >
                      {editingItem && editingItem.tab === 'payment_methods' && editingItem.oldVal === pm ? (
                        <div className="flex items-center gap-1.5 w-full">
                          <input
                            type="text"
                            value={editingItem.newVal}
                            onChange={(e) => setEditingItem({ ...editingItem, newVal: e.target.value })}
                            className="flex-1 px-2 py-1 bg-white border border-amber-400 rounded-lg text-xs"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={handleSaveEdit}
                            className="p-1 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingItem(null)}
                            className="p-1 bg-slate-300 text-slate-700 rounded-lg hover:bg-slate-400 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-1.5 truncate">
                            <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span className="font-semibold truncate">{pm}</span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => setEditingItem({ tab: 'payment_methods', oldVal: pm, newVal: pm })}
                              className="p-1 text-slate-500 hover:text-amber-700 hover:bg-amber-100 rounded-lg cursor-pointer"
                              title="Modifier"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteItem('payment_methods', pm)}
                              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                              title="Supprimer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors cursor-pointer"
          >
            Terminer
          </button>
        </div>
      </div>
    </div>
  );
};
