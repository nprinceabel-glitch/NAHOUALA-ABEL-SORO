import React, { useState, useEffect } from 'react';
import { ChurchConfig } from '../types';
import { 
  DEFAULT_CONTRIBUTION_TYPES, 
  DEFAULT_EXPENSE_CATEGORIES, 
  DEFAULT_PAYMENT_METHODS,
  DEFAULT_DEPARTMENTS,
  DEFAULT_EVENT_CATEGORIES,
  DEFAULT_TRAINING_CATEGORIES,
  DEFAULT_DOCUMENT_CATEGORIES,
  DEFAULT_PRAYER_CATEGORIES,
  getAllContributionTypes,
  getAllExpenseCategories,
  getAllPaymentMethods,
  getAllDepartments,
  getAllEventCategories,
  getAllTrainingCategories,
  getAllDocumentCategories,
  getAllPrayerCategories
} from '../lib/categoryHelpers';
import { 
  X, 
  Plus, 
  Trash2, 
  Edit3, 
  Check, 
  Layers, 
  HandCoins, 
  CreditCard, 
  Tag, 
  Users, 
  Calendar, 
  GraduationCap, 
  FileText, 
  Flame,
  Sparkles,
  Save
} from 'lucide-react';

export type CategorySectionKey = 
  | 'contributions' 
  | 'expenses' 
  | 'payment_methods' 
  | 'departments' 
  | 'events' 
  | 'trainings' 
  | 'documents' 
  | 'prayers';

interface ManageAllCategoriesModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ChurchConfig;
  onSaveConfig: (updatedConfig: ChurchConfig) => void;
  initialTab?: CategorySectionKey;
}

export const ManageAllCategoriesModal: React.FC<ManageAllCategoriesModalProps> = ({
  isOpen,
  onClose,
  config,
  onSaveConfig,
  initialTab = 'contributions',
}) => {
  const [activeTab, setActiveTab] = useState<CategorySectionKey>(initialTab);
  const [inputVal, setInputVal] = useState('');
  const [editingItem, setEditingItem] = useState<{ oldVal: string; newVal: string } | null>(null);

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

  // Active section data
  const getSectionData = (tab: CategorySectionKey) => {
    switch (tab) {
      case 'contributions':
        return {
          title: 'Types d\'Entrées & Dîmes',
          subtitle: 'Catégories d\'offrandes, dîmes, dons et souscriptions',
          icon: <HandCoins className="w-4 h-4 text-emerald-600" />,
          defaultList: DEFAULT_CONTRIBUTION_TYPES,
          customList: config.customContributionTypes || [],
          configKey: 'customContributionTypes' as const,
        };
      case 'expenses':
        return {
          title: 'Catégories de Dépenses & Charges',
          subtitle: 'Rubriques de sorties de caisse du temple',
          icon: <Tag className="w-4 h-4 text-rose-600" />,
          defaultList: DEFAULT_EXPENSE_CATEGORIES,
          customList: config.customExpenseCategories || [],
          configKey: 'customExpenseCategories' as const,
        };
      case 'payment_methods':
        return {
          title: 'Modes de Paiement & Caisses',
          subtitle: 'Moyens de règlement (Mobile Money, Espèces, Virement...)',
          icon: <CreditCard className="w-4 h-4 text-blue-600" />,
          defaultList: DEFAULT_PAYMENT_METHODS,
          customList: config.customPaymentMethods || [],
          configKey: 'customPaymentMethods' as const,
        };
      case 'departments':
        return {
          title: 'Départements & Ministères des Membres',
          subtitle: 'Pôles d\'activités de l\'église (Pastorale, Louange, Intercession...)',
          icon: <Users className="w-4 h-4 text-indigo-600" />,
          defaultList: DEFAULT_DEPARTMENTS,
          customList: config.customDepartments || [],
          configKey: 'customDepartments' as const,
        };
      case 'events':
        return {
          title: 'Types de Cultes & Événements',
          subtitle: 'Catégories de réunions (Culte Dominical, Veillée, Séminaire...)',
          icon: <Calendar className="w-4 h-4 text-amber-600" />,
          defaultList: DEFAULT_EVENT_CATEGORIES,
          customList: config.customEventCategories || [],
          configKey: 'customEventCategories' as const,
        };
      case 'trainings':
        return {
          title: 'Catégories de Formations (Pôle École)',
          subtitle: 'Domaines d\'enseignement biblique et de discipulat',
          icon: <GraduationCap className="w-4 h-4 text-purple-600" />,
          defaultList: DEFAULT_TRAINING_CATEGORIES,
          customList: config.customTrainingCategories || [],
          configKey: 'customTrainingCategories' as const,
        };
      case 'documents':
        return {
          title: 'Types de Documents & Fiches Pédagogiques',
          subtitle: 'Natures des fiches (Cours, Devoir, Examen, Support...)',
          icon: <FileText className="w-4 h-4 text-cyan-600" />,
          defaultList: DEFAULT_DOCUMENT_CATEGORIES,
          customList: config.customDocumentCategories || [],
          configKey: 'customDocumentCategories' as const,
        };
      case 'prayers':
        return {
          title: 'Catégories de Sujets de Prière',
          subtitle: 'Thématiques d\'intercession (Malades, Famille, Église, Nation...)',
          icon: <Flame className="w-4 h-4 text-orange-600" />,
          defaultList: DEFAULT_PRAYER_CATEGORIES,
          customList: config.customPrayerCategories || [],
          configKey: 'customPrayerCategories' as const,
        };
    }
  };

  const currentSection = getSectionData(activeTab);
  const allCurrent = Array.from(new Set([...currentSection.defaultList, ...currentSection.customList]));

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const val = inputVal.trim();
    if (!val) return;

    if (allCurrent.some((c) => c.toLowerCase() === val.toLowerCase())) {
      alert(`La catégorie "${val}" existe déjà.`);
      return;
    }

    const updatedCustom = [...currentSection.customList, val];
    onSaveConfig({
      ...config,
      [currentSection.configKey]: updatedCustom,
    });
    setInputVal('');
  };

  const handleDeleteCategory = (item: string) => {
    if (!confirm(`Supprimer la catégorie personnalisée "${item}" ?`)) return;

    const updatedCustom = currentSection.customList.filter((c) => c !== item);
    onSaveConfig({
      ...config,
      [currentSection.configKey]: updatedCustom,
    });
  };

  const handleSaveEdit = (oldVal: string, newVal: string) => {
    const trimmed = newVal.trim();
    if (!trimmed || trimmed === oldVal) {
      setEditingItem(null);
      return;
    }

    // Replace in custom list or add if modifying a default item
    const customList = [...currentSection.customList];
    const idx = customList.indexOf(oldVal);
    if (idx >= 0) {
      customList[idx] = trimmed;
    } else {
      customList.push(trimmed);
    }

    onSaveConfig({
      ...config,
      [currentSection.configKey]: customList,
    });
    setEditingItem(null);
  };

  return (
    <div 
      className="fixed inset-0 z-[60] overflow-y-auto bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div 
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-4 sm:p-5 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold font-serif text-base">Gestionnaire Général des Catégories</h3>
              <p className="text-xs text-slate-400">
                Créez, modifiez et organisez toutes les catégories de l'application
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Section Navigation Tabs */}
        <div className="bg-slate-100 p-2 border-b border-slate-200 overflow-x-auto flex gap-1.5 scrollbar-thin shrink-0">
          <button
            type="button"
            onClick={() => { setActiveTab('contributions'); setEditingItem(null); }}
            className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'contributions' ? 'bg-white text-slate-900 shadow-xs border border-slate-200' : 'text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            <HandCoins className="w-3.5 h-3.5 text-emerald-600" />
            <span>1. Entrées & Dîmes</span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('expenses'); setEditingItem(null); }}
            className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'expenses' ? 'bg-white text-slate-900 shadow-xs border border-slate-200' : 'text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            <Tag className="w-3.5 h-3.5 text-rose-600" />
            <span>2. Dépenses</span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('payment_methods'); setEditingItem(null); }}
            className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'payment_methods' ? 'bg-white text-slate-900 shadow-xs border border-slate-200' : 'text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5 text-blue-600" />
            <span>3. Paiements</span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('departments'); setEditingItem(null); }}
            className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'departments' ? 'bg-white text-slate-900 shadow-xs border border-slate-200' : 'text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-indigo-600" />
            <span>4. Départements</span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('events'); setEditingItem(null); }}
            className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'events' ? 'bg-white text-slate-900 shadow-xs border border-slate-200' : 'text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            <Calendar className="w-3.5 h-3.5 text-amber-600" />
            <span>5. Types de Cultes</span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('trainings'); setEditingItem(null); }}
            className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'trainings' ? 'bg-white text-slate-900 shadow-xs border border-slate-200' : 'text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5 text-purple-600" />
            <span>6. Formations</span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('documents'); setEditingItem(null); }}
            className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'documents' ? 'bg-white text-slate-900 shadow-xs border border-slate-200' : 'text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-cyan-600" />
            <span>7. Fiches & Docs</span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('prayers'); setEditingItem(null); }}
            className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'prayers' ? 'bg-white text-slate-900 shadow-xs border border-slate-200' : 'text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-orange-600" />
            <span>8. Prières</span>
          </button>
        </div>

        {/* Section Content */}
        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto min-h-0 flex-1">
          {/* Header of Section */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                {currentSection.icon}
                <span>{currentSection.title}</span>
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{currentSection.subtitle}</p>
            </div>

            <div className="text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-lg">
              {allCurrent.length} {allCurrent.length > 1 ? 'catégories actives' : 'catégorie active'}
            </div>
          </div>

          {/* Add Category Form */}
          <form onSubmit={handleAddCategory} className="flex gap-2">
            <input
              type="text"
              required
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder={`Ajouter une nouvelle catégorie (${currentSection.title.toLowerCase()})...`}
              className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Créer</span>
            </button>
          </form>

          {/* Categories Grid / List */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pr-1">
            {allCurrent.map((item) => {
              const isCustom = currentSection.customList.includes(item);
              const isEditing = editingItem?.oldVal === item;

              return (
                <div
                  key={item}
                  className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                    isCustom 
                      ? 'bg-amber-50/60 border-amber-300/80 shadow-2xs' 
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  {isEditing ? (
                    <div className="flex items-center gap-1.5 flex-1">
                      <input
                        type="text"
                        value={editingItem.newVal}
                        onChange={(e) => setEditingItem({ ...editingItem, newVal: e.target.value })}
                        className="w-full text-xs font-bold p-1 bg-white border border-amber-400 rounded"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(editingItem.oldVal, editingItem.newVal)}
                        className="p-1 rounded bg-emerald-600 text-white hover:bg-emerald-700"
                        title="Valider la modification"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingItem(null)}
                        className="p-1 rounded bg-slate-200 text-slate-600 hover:bg-slate-300"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="overflow-hidden">
                        <div className="text-xs font-bold text-slate-800 truncate">{item}</div>
                        <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                          {isCustom ? (
                            <span className="text-amber-700 font-semibold">Personnalisée</span>
                          ) : (
                            <span className="text-slate-400">Standard système</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setEditingItem({ oldVal: item, newVal: item })}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-700 hover:bg-amber-100 transition-colors"
                          title="Modifier le nom de cette catégorie"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        {isCustom && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(item)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Supprimer cette catégorie"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>

        </div>

        {/* Footer */}
        <div className="bg-slate-50 border-t border-slate-200 p-4 flex items-center justify-between shrink-0">
          <div className="text-[11px] text-slate-500">
            Les catégories créées ou modifiées sont immédiatement disponibles dans tous les formulaires et filtres.
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer shadow-xs"
          >
            Terminer & Fermer
          </button>
        </div>

      </div>
    </div>
  );
};
