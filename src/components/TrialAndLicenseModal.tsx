import React, { useState, useEffect } from 'react';
import { LicenseService } from '../services/licenseService';
import { CreatorLicenseService, CreatorPaymentConfig } from '../services/creatorLicenseService';
import { CreatorLicenseAdminModal } from './CreatorLicenseAdminModal';
import { ChurchConfig } from '../types';
import { 
  X, 
  Crown, 
  Sparkles, 
  CheckCircle2, 
  CreditCard, 
  Smartphone, 
  Key, 
  ShieldCheck, 
  Clock, 
  Download,
  AlertCircle,
  HelpCircle,
  QrCode,
  FileCheck,
  Copy,
  Check,
  Send,
  Lock,
  ExternalLink,
  PhoneCall
} from 'lucide-react';

interface TrialAndLicenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLicenseActivated?: () => void;
  forcePaymentMode?: boolean;
  churchConfig?: ChurchConfig;
}

export const TrialAndLicenseModal: React.FC<TrialAndLicenseModalProps> = ({
  isOpen,
  onClose,
  onLicenseActivated,
  forcePaymentMode = false,
  churchConfig,
}) => {
  const [trialStatus, setTrialStatus] = useState(() => LicenseService.getTrialStatus());
  const [licenseInfo, setLicenseInfo] = useState(() => LicenseService.getLicenseInfo());
  const [creatorConfig, setCreatorConfig] = useState<CreatorPaymentConfig>(() => 
    CreatorLicenseService.getCreatorConfig()
  );

  // Payment tab: 'momo' | 'card' | 'key' | 'wire'
  const [selectedMethod, setSelectedMethod] = useState<'momo' | 'card' | 'key' | 'wire'>('momo');
  const [momoProvider, setMomoProvider] = useState<'Orange Money' | 'MTN MoMo' | 'Moov Money'>('Orange Money');
  const [userIdentifier, setUserIdentifier] = useState('');
  const [identifierType, setIdentifierType] = useState<'email' | 'phone' | 'google'>('phone');
  const [activationKeyInput, setActivationKeyInput] = useState('');
  const [keyError, setKeyError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [copiedOM, setCopiedOM] = useState(false);
  const [isCreatorAdminOpen, setIsCreatorAdminOpen] = useState(false);

  // Card form state
  const [cardNumber, setCardNumber] = useState('');
  const [cardExp, setCardExp] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [cardHolder, setCardHolder] = useState('');

  const fallbackConfig: ChurchConfig = churchConfig || {
    churchName: 'Grande Mission Évangélique et Réveil',
    acronym: 'GES',
    tagline: 'Libérés pour servir, formés pour régner',
    address: 'Abidjan, Côte d\'Ivoire',
    phone: '+225 07 47 15 82 45',
    email: 'contact@eglise-pro.org',
    leadPastor: 'Pasteur Principal',
    currency: 'FCFA',
  };

  const [momoSenderName, setMomoSenderName] = useState('');
  const [momoSenderPhone, setMomoSenderPhone] = useState('');
  const [momoTxRef, setMomoTxRef] = useState('');
  const [submissionSuccess, setSubmissionSuccess] = useState<string | null>(null);

  const handleSubmitPaymentProof = (method: 'Orange Money' | 'Carte Bancaire') => {
    const ref = method === 'Orange Money' ? momoTxRef.trim() : `CB-${Date.now().toString().slice(-6)}`;
    if (!ref) {
      setKeyError("Veuillez renseigner le numéro / ID de transaction de votre reçu Orange Money ou bancaire.");
      return;
    }

    setIsProcessing(true);
    setKeyError(null);

    const submission = CreatorLicenseService.submitPaymentProof({
      clientName: momoSenderName.trim() || fallbackConfig.churchName,
      churchName: fallbackConfig.churchName,
      clientPhone: momoSenderPhone.trim() || userIdentifier.trim() || fallbackConfig.phone,
      clientEmail: fallbackConfig.email,
      method,
      amount: method === 'Orange Money' ? creatorConfig.priceFcfa : creatorConfig.priceEur,
      currency: method === 'Orange Money' ? 'FCFA' : 'EUR',
      transactionRef: ref,
      notes: `Soumis par le client depuis l'application`,
    });

    setTimeout(() => {
      setIsProcessing(false);
      setSubmissionSuccess(submission.transactionRef);
    }, 800);
  };

  const handleApplyKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setKeyError(null);

    if (!activationKeyInput.trim() || activationKeyInput.trim().length < 8) {
      setKeyError('Veuillez entrer une clé de licence valide (ex: GES-EM-XXXX-XXXX-PRO ou GES-TEL-XXXX-XXXX-PRO).');
      return;
    }

    setIsProcessing(true);
    const res = await LicenseService.verifyAndActivateKeyRemoteAware(activationKeyInput, userIdentifier.trim());
    if (res.success) {
      setTrialStatus(LicenseService.getTrialStatus());
      setLicenseInfo(LicenseService.getLicenseInfo());
      CreatorLicenseService.syncCurrentAccountHeartbeat(fallbackConfig);
      setIsProcessing(false);
      setPaymentSuccess(true);
      if (onLicenseActivated) onLicenseActivated();
    } else {
      setIsProcessing(false);
      setKeyError(res.message || 'Clé de licence invalide, révoquée ou expirée.');
    }
  };

  const handleCopyOrangeMoney = () => {
    navigator.clipboard.writeText(creatorConfig.orangeMoney.phone);
    setCopiedOM(true);
    setTimeout(() => setCopiedOM(false), 2500);
  };

  const totalDays = Math.max(1, trialStatus.totalTrialDays || 90);
  const daysPct = Math.min(100, Math.round(((totalDays - trialStatus.daysRemaining) / totalDays) * 100));

  useEffect(() => {
    const syncStatus = () => {
      setTrialStatus(LicenseService.getTrialStatus());
      setLicenseInfo(LicenseService.getLicenseInfo());
    };
    const syncCreatorCfg = () => {
      setCreatorConfig(CreatorLicenseService.getCreatorConfig());
    };
    window.addEventListener('ges-license-updated', syncStatus);
    window.addEventListener('ges-creator-config-updated', syncCreatorCfg);
    return () => {
      window.removeEventListener('ges-license-updated', syncStatus);
      window.removeEventListener('ges-creator-config-updated', syncCreatorCfg);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setTrialStatus(LicenseService.getTrialStatus());
    setLicenseInfo(LicenseService.getLicenseInfo());
    setCreatorConfig(CreatorLicenseService.getCreatorConfig());
    CreatorLicenseService.fetchCreatorPaymentConfig()
      .then((cfg) => {
        if (cfg) setCreatorConfig(cfg);
      })
      .catch(() => {});
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !trialStatus.isExpired) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, trialStatus.isExpired, onClose]);

  if (!isOpen) return null;

  return (
    <>
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto"
        onClick={!trialStatus.isExpired ? onClose : undefined}
      >
        <div 
          className="relative w-full max-w-2xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh] my-auto"
          onClick={(e) => e.stopPropagation()}
        >
          
          {/* Header */}
          <div className="relative p-5 sm:p-6 bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-600 text-slate-950 shrink-0">
            {!trialStatus.isExpired && (
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 rounded-full bg-black/10 hover:bg-black/20 text-slate-950 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            )}

            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-950 text-amber-400 flex items-center justify-center shadow-md shrink-0">
                <Crown className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-black tracking-tight text-slate-950">
                    {trialStatus.isLifetime
                      ? 'Licence Définitive Activée'
                      : 'Licence & Activation GES-E-PRO'}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-950 text-amber-300 font-bold text-[10px] uppercase tracking-wider">
                    {trialStatus.isLifetime
                      ? 'À Vie'
                      : trialStatus.isRevoked
                      ? 'Licence Retirée'
                      : `Essai ${totalDays} Jours`}
                  </span>
                </div>
                <p className="text-xs text-slate-900 font-medium mt-0.5">
                  Tarif unique : 35,00 € (~23 000 FCFA) à vie sans abonnement mensuel
                </p>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="p-4 sm:p-6 space-y-5 overflow-y-auto flex-1 min-h-0">
            {(paymentSuccess || trialStatus.isLifetime) && !trialStatus.isRevoked ? (
              /* Activated view */
              <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center shadow-inner">
                  <CheckCircle2 className="w-9 h-9 stroke-[2.5]" />
                </div>

                <div>
                  <h3 className="text-lg font-black text-emerald-950">
                    Félicitations ! Votre application est activée à vie.
                  </h3>
                  <p className="text-xs text-emerald-800 mt-1 max-w-md mx-auto">
                    Votre église bénéficie désormais d'un accès illimité et permanent sans aucune date d'expiration ni redevance mensuelle.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-white border border-emerald-200 text-left text-xs space-y-2 max-w-md mx-auto">
                  <div className="flex justify-between items-center text-slate-600">
                    <span>Clé de Licence :</span>
                    <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded select-all">
                      {licenseInfo.licenseKey || 'Licence Active'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-slate-600">
                    <span>Montant Réglé :</span>
                    <span className="font-bold text-slate-900">35,00 € / 23 000 FCFA (Paiement Unique)</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-600">
                    <span>Mode de Règlement :</span>
                    <span className="font-medium text-slate-800">{licenseInfo.purchaseMethod || 'Validé'}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-600">
                    <span>Statut :</span>
                    <span className="text-emerald-700 font-bold flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> Licence Perpétuelle Active
                    </span>
                  </div>
                </div>

                <button
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-colors shadow-md cursor-pointer"
                >
                  Accéder à l'application
                </button>
              </div>
            ) : (
              /* Trial Status / Revoked Status and Purchase Options */
              <>
                {trialStatus.isRevoked ? (
                  <div className="p-4 rounded-2xl bg-red-50 border-2 border-red-300 space-y-2">
                    <div className="flex items-center gap-2 text-red-900 font-black text-xs uppercase">
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                      <span>Licence Retirée ou Suspendue par l'Administrateur</span>
                    </div>
                    <p className="text-xs text-red-800">
                      {trialStatus.revokedReason || 'Votre licence actuelle a été retirée.'} Saisissez une nouvelle clé d'activation valide ci-dessous ou contactez Prince Abel (+225 07 47 15 82 45).
                    </p>
                  </div>
                ) : (
                  /* Countdown Card */
                  <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-amber-700" />
                        <span className="text-xs font-bold text-amber-950 uppercase tracking-wider">
                          Période d'Essai Gratuite de {totalDays} Jours
                        </span>
                      </div>
                      <span className="text-xs font-black text-amber-900 bg-amber-200/80 px-2.5 py-1 rounded-full">
                        {trialStatus.daysRemaining} jour(s) restant(s) sur {totalDays}
                      </span>
                    </div>

                    <div className="w-full h-2 rounded-full bg-amber-200/60 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-amber-500 to-yellow-500 rounded-full transition-all duration-500"
                        style={{ width: `${daysPct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-amber-900 font-medium">
                      <span>Début : {totalDays} jours offerts pour tester avec votre communauté</span>
                      <span>Après essai : 35 € (~23 000 FCFA) en paiement unique</span>
                    </div>
                  </div>
                )}

                {/* Identification for key generation */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Key className="w-3.5 h-3.5 text-amber-600" />
                      <span>Votre Identifiant pour Génération Automatique de la Clé :</span>
                    </h4>
                    <span className="text-[10px] text-slate-500 font-semibold">
                      Lié à votre licence
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <select
                        value={identifierType}
                        onChange={(e) => setIdentifierType(e.target.value as any)}
                        className="w-full px-2.5 py-2 rounded-xl bg-white border border-slate-300 text-xs font-medium outline-none focus:ring-2 focus:ring-amber-500"
                      >
                        <option value="phone">Numéro de Téléphone</option>
                        <option value="email">Adresse Email</option>
                        <option value="google">Compte Google</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        placeholder={
                          identifierType === 'phone'
                            ? 'Ex: +225 07 00 12 34 56'
                            : identifierType === 'email'
                            ? 'Ex: pasteur@gmail.com'
                            : 'Ex: moncompte@gmail.com'
                        }
                        value={userIdentifier}
                        onChange={(e) => setUserIdentifier(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs font-mono outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Payment Tabs */}
                <div className="space-y-4 pt-1">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-600" />
                      Choisir votre mode de règlement (35,00 € / 23 000 FCFA)
                    </h3>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedMethod('momo')}
                      className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                        selectedMethod === 'momo'
                          ? 'bg-amber-500 text-slate-950 border-amber-600 shadow-xs'
                          : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      <Smartphone className="w-4 h-4" />
                      <span>Mobile Money</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedMethod('card')}
                      className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                        selectedMethod === 'card'
                          ? 'bg-amber-500 text-slate-950 border-amber-600 shadow-xs'
                          : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>Carte Bancaire</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedMethod('key')}
                      className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                        selectedMethod === 'key'
                          ? 'bg-amber-500 text-slate-950 border-amber-600 shadow-xs'
                          : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      <Key className="w-4 h-4" />
                      <span>Entrer une Clé</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedMethod('wire')}
                      className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                        selectedMethod === 'wire'
                          ? 'bg-amber-500 text-slate-950 border-amber-600 shadow-xs'
                          : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      <FileCheck className="w-4 h-4" />
                      <span>Virement / RIB</span>
                    </button>
                  </div>

                  {/* TAB CONTENT 1: MOBILE MONEY (ORANGE MONEY HIGHLIGHTED) */}
                  {selectedMethod === 'momo' && (
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                      {/* Operator selector */}
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => setMomoProvider('Orange Money')}
                          className={`p-2.5 rounded-xl border text-xs font-bold text-center cursor-pointer flex flex-col items-center gap-0.5 ${
                            momoProvider === 'Orange Money'
                              ? 'bg-orange-500 text-white border-orange-600 shadow-xs'
                              : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          <span>Orange Money</span>
                          <span className="text-[10px] font-normal opacity-90">Disponible</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setMomoProvider('MTN MoMo')}
                          className={`p-2.5 rounded-xl border text-xs font-bold text-center cursor-pointer flex flex-col items-center gap-0.5 ${
                            momoProvider === 'MTN MoMo'
                              ? 'bg-amber-400 text-slate-950 border-amber-500 shadow-xs'
                              : 'bg-white border-slate-200 text-slate-500'
                          }`}
                        >
                          <span>MTN MoMo</span>
                          <span className="text-[9.5px] font-normal text-amber-700">Bientôt</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setMomoProvider('Moov Money')}
                          className={`p-2.5 rounded-xl border text-xs font-bold text-center cursor-pointer flex flex-col items-center gap-0.5 ${
                            momoProvider === 'Moov Money'
                              ? 'bg-blue-600 text-white border-blue-700 shadow-xs'
                              : 'bg-white border-slate-200 text-slate-500'
                          }`}
                        >
                          <span>Moov Money</span>
                          <span className="text-[9.5px] font-normal text-blue-700">Bientôt</span>
                        </button>
                      </div>

                      {/* Orange Money specifics */}
                      {momoProvider === 'Orange Money' && (
                        <div className="p-4 rounded-2xl bg-orange-50 border-2 border-orange-300 space-y-3 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-orange-950 text-sm">
                              Compte Officiel Orange Money Concepteur
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-orange-600 text-white font-black text-[11px]">
                              23 000 FCFA
                            </span>
                          </div>

                          <div className="p-3 bg-white rounded-xl border border-orange-200 flex items-center justify-between gap-2">
                            <div>
                              <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                                Numéro de Paiement Orange Money
                              </div>
                              <div className="text-lg font-black font-mono text-orange-600">
                                {creatorConfig.orangeMoney.phone}
                              </div>
                              <div className="text-[11px] text-slate-600 font-medium">
                                Titulaire : <strong>{creatorConfig.orangeMoney.accountHolder}</strong>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={handleCopyOrangeMoney}
                              className="px-3 py-2 rounded-xl bg-orange-100 hover:bg-orange-200 text-orange-900 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                            >
                              {copiedOM ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                              <span>{copiedOM ? 'Copié !' : 'Copier'}</span>
                            </button>
                          </div>

                          <p className="text-[11.5px] text-orange-900 leading-relaxed">
                            {creatorConfig.orangeMoney.instructions}
                          </p>

                          <div className="space-y-2 pt-2 border-t border-orange-200">
                            <div className="text-[11px] font-bold text-orange-950 uppercase">
                              Déclarer votre transfert & Obtenir votre clé :
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <input
                                type="text"
                                placeholder="Nom de l'expéditeur (ex: Pasteur Paul)"
                                value={momoSenderName}
                                onChange={(e) => setMomoSenderName(e.target.value)}
                                className="px-2.5 py-2 rounded-xl bg-white border border-orange-200 text-xs text-slate-800"
                              />
                              <input
                                type="text"
                                placeholder="Numéro ayant payé (+225...)"
                                value={momoSenderPhone}
                                onChange={(e) => setMomoSenderPhone(e.target.value)}
                                className="px-2.5 py-2 rounded-xl bg-white border border-orange-200 text-xs text-slate-800"
                              />
                            </div>
                            <input
                              type="text"
                              placeholder="Référence / ID de transaction SMS (ex: CI260924.123456)"
                              value={momoTxRef}
                              onChange={(e) => setMomoTxRef(e.target.value)}
                              className="w-full px-2.5 py-2 rounded-xl bg-white border-2 border-orange-400 font-mono text-xs text-slate-900 font-bold"
                            />
                          </div>

                          {submissionSuccess && (
                            <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-xl text-xs text-emerald-900 space-y-1.5 animate-in fade-in">
                              <div className="font-bold flex items-center gap-1.5 text-emerald-800">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                <span>Preuve de paiement soumise (Réf: {submissionSuccess})</span>
                              </div>
                              <p className="text-[11px] text-emerald-800">
                                Dès confirmation du crédit sur le compte de Prince Abel (+225 07 47 15 82 45), la clé officielle sera délivrée. Contactez Prince Abel sur WhatsApp pour validation immédiate :
                              </p>
                            </div>
                          )}

                          <div className="flex flex-col sm:flex-row gap-2 pt-1">
                            <a
                              href={`https://wa.me/2250747158245?text=${encodeURIComponent(`Bonjour Prince Abel,\nJe viens d'effectuer le transfert Orange Money de 23 000 FCFA pour la licence GES-E-PRO de l'église (${fallbackConfig.churchName}).\n- Expéditeur : ${momoSenderName || fallbackConfig.churchName}\n- Contact : ${momoSenderPhone || fallbackConfig.phone}\n- Réf Transaction : ${momoTxRef || 'À vérifier'}\nMerci de me transmettre ma clé d'activation officielle.`)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs"
                            >
                              <Send className="w-4 h-4" />
                              <span>Envoyer la preuve sur WhatsApp (+225 07 47 15 82 45)</span>
                            </a>

                            <button
                              type="button"
                              onClick={() => handleSubmitPaymentProof('Orange Money')}
                              disabled={isProcessing}
                              className="py-2.5 px-4 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-md cursor-pointer disabled:opacity-50"
                            >
                              {isProcessing ? 'Enregistrement...' : 'Soumettre Référence Paiement'}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* MTN & Moov notice */}
                      {(momoProvider === 'MTN MoMo' || momoProvider === 'Moov Money') && (
                        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-2">
                          <div className="font-bold">
                            Le paiement par {momoProvider} est non disponible pour l'instant (à renseigner plus tard).
                          </div>
                          <p className="text-[11.5px] text-amber-900">
                            Veuillez utiliser le compte principal <strong>Orange Money ({creatorConfig.orangeMoney.phone})</strong> ou la <strong>Carte Bancaire</strong> pour débloquer immédiatement votre application.
                          </p>
                          <button
                            type="button"
                            onClick={() => setMomoProvider('Orange Money')}
                            className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-slate-950 font-bold text-xs"
                          >
                            Basculer sur Orange Money
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB CONTENT 2: CARTE DE CREDIT */}
                  {selectedMethod === 'card' && (
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                      <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-950 flex items-center justify-between">
                        <div>
                          <div className="text-[10px] font-bold text-blue-800 uppercase">
                            Compte de Réception Carte Bancaire
                          </div>
                          <div className="font-mono font-black text-blue-900">
                            {creatorConfig.creditCard.cardNumber}
                          </div>
                          <div className="text-[11px] text-blue-800">
                            Titulaire : <strong>{creatorConfig.creditCard.cardHolder}</strong>
                          </div>
                        </div>
                        <span className="font-bold text-sm text-blue-950">35,00 €</span>
                      </div>

                      <div className="space-y-2.5 text-xs">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Nom sur votre carte</label>
                          <input
                            type="text"
                            placeholder="Ex: Dr. Emmanuel Kouassi"
                            value={cardHolder}
                            onChange={(e) => setCardHolder(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs focus:ring-2 focus:ring-amber-500 outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Numéro de Carte de Paiement</label>
                          <input
                            type="text"
                            placeholder="4123 •••• •••• 4567"
                            value={cardNumber}
                            onChange={(e) => setCardNumber(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs font-mono focus:ring-2 focus:ring-amber-500 outline-none"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Date d'expiration</label>
                            <input
                              type="text"
                              placeholder="MM/AA"
                              value={cardExp}
                              onChange={(e) => setCardExp(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs text-center focus:ring-2 focus:ring-amber-500 outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Code CVC</label>
                            <input
                              type="password"
                              placeholder="123"
                              maxLength={4}
                              value={cardCvc}
                              onChange={(e) => setCardCvc(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs text-center focus:ring-2 focus:ring-amber-500 outline-none"
                            />
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSubmitPaymentProof('Carte Bancaire')}
                          disabled={isProcessing}
                          className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer disabled:opacity-50 mt-2"
                        >
                          {isProcessing ? (
                            <span>Transmission pour débit & vérification...</span>
                          ) : (
                            <>
                              <ShieldCheck className="w-4 h-4" />
                              <span>Valider le Paiement Sécurisé (35,00 €)</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* TAB CONTENT 3: ENTRER UNE CLE D'ACTIVATION */}
                  {selectedMethod === 'key' && (
                    <form onSubmit={handleApplyKey} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                      <div className="text-xs pb-1">
                        <span className="font-semibold text-slate-700">Vous avez reçu une clé d'activation ?</span>
                        <p className="text-[11.5px] text-slate-500 mt-0.5">
                          Saisissez la clé transmise par Prince Abel (par WhatsApp, SMS ou Email) pour activer instantanément votre accès illimité.
                        </p>
                      </div>

                      <div className="space-y-2 text-xs">
                        <input
                          type="text"
                          placeholder="Ex: GES-TEL-8F22-4B3A-PRO"
                          value={activationKeyInput}
                          onChange={(e) => {
                            setActivationKeyInput(e.target.value);
                            setKeyError(null);
                          }}
                          className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-xs font-mono uppercase tracking-wider focus:ring-2 focus:ring-amber-500 outline-none"
                        />

                        {keyError && (
                          <div className="text-red-600 text-[11px] flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5" />
                            <span>{keyError}</span>
                          </div>
                        )}

                        <button
                          type="submit"
                          disabled={isProcessing}
                          className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer disabled:opacity-50"
                        >
                          {isProcessing ? (
                            <span>Vérification de la clé...</span>
                          ) : (
                            <>
                              <Key className="w-4 h-4" />
                              <span>Vérifier et Activer la Licence à Vie</span>
                            </>
                          )}
                        </button>

                        <div className="pt-2 text-center">
                          <a
                            href={`https://wa.me/2250747158245?text=${encodeURIComponent(`Bonjour Prince Abel,\nJ'ai besoin de ma clé d'activation pour GES-E-PRO. Mon église : ${fallbackConfig.churchName}, Contact : ${userIdentifier || 'non renseigné'}.`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11.5px] text-emerald-700 hover:underline font-semibold inline-flex items-center gap-1"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Demander ma clé sur WhatsApp au concepteur (+225 07 47 15 82 45)</span>
                          </a>
                        </div>
                      </div>
                    </form>
                  )}

                  {/* TAB CONTENT 4: VIREMENT / RIB */}
                  {selectedMethod === 'wire' && (
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
                      <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-950 space-y-1">
                        <div className="font-bold">Compte bancaire : Non disponible pour l'instant (à renseigner plus tard).</div>
                        <p className="text-[11px] text-amber-900">
                          Pour le moment, veuillez effectuer votre règlement par <strong>Orange Money (+225 07 47 15 82 45)</strong> ou par <strong>Carte Bancaire</strong>.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedMethod('momo')}
                        className="w-full py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2"
                      >
                        <Smartphone className="w-4 h-4" />
                        <span>Payer par Orange Money (+225 07 47 15 82 45)</span>
                      </button>
                    </div>
                  )}

                </div>
              </>
            )}
          </div>

          {/* Footer */}
          <div className="p-4 bg-slate-100 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <button
              type="button"
              onClick={() => setIsCreatorAdminOpen(true)}
              className="text-[11px] text-amber-800 hover:text-amber-950 font-bold flex items-center gap-1.5 cursor-pointer px-2 py-1 rounded-lg bg-amber-100/70 hover:bg-amber-200/80 transition-colors"
            >
              <Crown className="w-3.5 h-3.5 text-amber-600" />
              <span>Espace Concepteur & Générateur de Clés</span>
            </button>

            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-[11px] text-slate-500">
                Support Concepteur : +225 07 47 15 82 45
              </span>
              {!trialStatus.isExpired && (
                <button
                  onClick={onClose}
                  className="px-4 py-1.5 rounded-lg bg-white hover:bg-slate-200 text-slate-700 font-semibold transition-colors cursor-pointer border border-slate-300"
                >
                  Fermer
                </button>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* Creator Admin Modal */}
      {isCreatorAdminOpen && (
        <CreatorLicenseAdminModal
          isOpen={isCreatorAdminOpen}
          onClose={() => {
            setIsCreatorAdminOpen(false);
            setCreatorConfig(CreatorLicenseService.getCreatorConfig());
          }}
          churchConfig={fallbackConfig}
          onKeyActivatedLocally={() => {
            setTrialStatus(LicenseService.getTrialStatus());
            setLicenseInfo(LicenseService.getLicenseInfo());
            if (onLicenseActivated) onLicenseActivated();
          }}
        />
      )}
    </>
  );
};
