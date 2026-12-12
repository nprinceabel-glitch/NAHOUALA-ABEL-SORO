import React, { useState, useRef, useEffect } from 'react';
import { ChurchConfig, SavedSignatureItem, UserRole } from '../types';
import { SignatureService } from '../services/signatureService';
import { generateStandardRoleStamp, ROLE_STAMP_DEFAULTS } from '../services/stampGeneratorService';
import { CollaboratorSignatureStampModal } from './CollaboratorSignatureStampModal';
import { 
  X, 
  PenTool, 
  Stamp, 
  Upload, 
  Trash2, 
  RotateCcw, 
  CheckCircle2, 
  AlertCircle,
  Eye,
  FileCheck,
  BookmarkCheck,
  Sparkles,
  Users
} from 'lucide-react';

interface DigitalSignatureStampModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ChurchConfig;
  onSaveConfig: (updated: ChurchConfig) => void;
}

export const DigitalSignatureStampModal: React.FC<DigitalSignatureStampModalProps> = ({
  isOpen,
  onClose,
  config,
  onSaveConfig,
}) => {
  const [signatureUrl, setSignatureUrl] = useState<string | undefined>(config.signatureUrl);
  const [stampUrl, setStampUrl] = useState<string | undefined>(config.stampUrl);
  const [signatoryTitle, setSignatoryTitle] = useState<string>(
    config.signatoryTitle || `${config.leadPastor} - Pasteur Principal`
  );
  const [activeTab, setActiveTab] = useState<'upload' | 'draw' | 'vault'>('upload');
  const [isDrawing, setIsDrawing] = useState(false);
  const [inkColor, setInkColor] = useState<'#1e3a8a' | '#0f172a'>('#1e3a8a');
  const [savedVault, setSavedVault] = useState<SavedSignatureItem[]>(() =>
    SignatureService.getSavedSignatures(config)
  );
  const [editingRole, setEditingRole] = useState<UserRole | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const sigFileInputRef = useRef<HTMLInputElement>(null);
  const stampFileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (isOpen) {
      setSignatureUrl(config.signatureUrl);
      setStampUrl(config.stampUrl);
      setSignatoryTitle(config.signatoryTitle || `${config.leadPastor} - Pasteur Principal`);
      setSavedVault(SignatureService.getSavedSignatures(config));
      setFeedback(null);
    }
  }, [isOpen, config]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Process signature or stamp image upload
  const handleProcessImage = async (file: File, target: 'signature' | 'stamp') => {
    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'error', message: 'Veuillez sélectionner un fichier image (PNG, JPG, SVG).' });
      return;
    }

    if (target === 'signature') {
      try {
        const dataUrl = await SignatureService.processUploadedSignature(file, true);
        setSignatureUrl(dataUrl);
        SignatureService.saveSignatureToVault({
          label: signatoryTitle || `${config.leadPastor} - Pasteur Principal`,
          roleOrOwner: 'Signature Officielle Église',
          dataUrl,
        });
        setSavedVault(SignatureService.getSavedSignatures());
        setFeedback({ type: 'success', message: 'Signature importée et conservée pour les futurs documents !' });
      } catch (err: any) {
        setFeedback({ type: 'error', message: err?.message || 'Erreur lors de l\'importation de la signature.' });
      }
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setFeedback({ type: 'error', message: 'Image trop volumineuse (maximum 8 Mo).' });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;

      if (file.type.includes('svg')) {
        setStampUrl(result);
        setFeedback({ 
          type: 'success', 
          message: 'Tampon vectoriel importé avec succès !' 
        });
        return;
      }

      const img = new Image();
      img.onload = () => {
        const MAX_DIM = 600;
        let { width, height } = img;
        if (width > MAX_DIM || height > MAX_DIM) {
          if (width > height) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          } else {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/png', 0.95);
          setStampUrl(dataUrl);
          setFeedback({ type: 'success', message: 'Tampon numérique officiel importé avec succès !' });
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  // Accurate Pointer Events drawing with canvas/DOM coordinate scaling
  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / (rect.width || 1);
    const scaleY = canvas.height / (rect.height || 1);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const startDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.setPointerCapture(e.pointerId);
    setIsDrawing(true);
    const { x, y } = getCanvasPoint(e);

    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = inkColor;
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCanvasPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const saveDrawnSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = SignatureService.exportTrimmedCanvasPng(canvas);
    if (!dataUrl) {
      setFeedback({ type: 'error', message: 'Veuillez tracer votre signature avant de valider.' });
      return;
    }
    setSignatureUrl(dataUrl);
    SignatureService.saveSignatureToVault({
      label: signatoryTitle.trim() || `${config.leadPastor} - Pasteur Principal`,
      roleOrOwner: 'Signature Officielle Église',
      dataUrl,
    });
    setSavedVault(SignatureService.getSavedSignatures());
    setActiveTab('upload');
    setFeedback({ type: 'success', message: 'Signature manuscrite enregistrée et conservée pour les futurs documents !' });
  };

  const handleSave = () => {
    if (signatureUrl) {
      SignatureService.saveSignatureToVault({
        label: signatoryTitle.trim() || `${config.leadPastor} - Pasteur Principal`,
        roleOrOwner: 'Signature Officielle Église',
        dataUrl: signatureUrl,
      });
    }
    const latestVault = SignatureService.getSavedSignatures().filter((s) => s.id !== 'official-primary');
    const updated: ChurchConfig = {
      ...config,
      signatureUrl,
      stampUrl,
      signatoryTitle: signatoryTitle.trim() || undefined,
      savedSignatures: latestVault,
    };
    onSaveConfig(updated);
    setFeedback({ type: 'success', message: 'Signature et tampon officiels enregistrés et conservés avec succès !' });
    setTimeout(() => {
      onClose();
    }, 600);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[80] overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 my-auto"
      >
        {/* Header */}
        <div className="bg-slate-900 text-white p-4 sm:p-5 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center">
              <Stamp className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold font-serif">Signature & Tampon Numériques Officiels</h2>
              <p className="text-xs text-slate-400">
                Conservés pour vos fiches d'inscription, cartes, diplômes, reçus et certificats ({config.acronym})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feedback Alert */}
        {feedback && (
          <div className={`px-6 py-2.5 text-xs flex items-center gap-2 shrink-0 ${
            feedback.type === 'success' 
              ? 'bg-emerald-50 text-emerald-800 border-b border-emerald-200' 
              : 'bg-rose-50 text-rose-800 border-b border-rose-200'
          }`}>
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        <div className="p-4 sm:p-6 space-y-6 overflow-y-auto flex-1 min-h-0 text-xs">
          
          {/* Titre & Qualité du signataire */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
            <label className="block font-bold text-slate-800 text-xs">
              Titre / Qualité Officielle du Signataire
            </label>
            <input
              type="text"
              value={signatoryTitle}
              onChange={(e) => setSignatoryTitle(e.target.value)}
              placeholder="Ex: Le Pasteur Principal, Le Secrétaire Général, Le Collège Pastoral"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50 text-xs"
            />
            <p className="text-[11px] text-slate-500">
              Ce titre apparaîtra en dessous de la signature et du tampon sur les fiches d'inscription, cartes et reçus.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* 1. SIGNATURE NUMÉRIQUE */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-white flex flex-col justify-between shadow-xs">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                    <PenTool className="w-4 h-4 text-blue-600" />
                    Signature Numérique
                  </span>
                  {signatureUrl && (
                    <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Active
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-slate-500 mt-1">
                  Signez à l'écran, importez une image ou réutilisez une signature conservée.
                </p>

                {/* Switch Between Upload, Draw, and Vault */}
                <div className="flex items-center gap-1 mt-3 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setActiveTab('upload')}
                    className={`flex-1 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                      activeTab === 'upload' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Importer
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('draw')}
                    className={`flex-1 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                      activeTab === 'draw' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Signer
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('vault')}
                    className={`flex-1 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                      activeTab === 'vault' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Conservées ({savedVault.length})
                  </button>
                </div>

                {/* Upload Mode */}
                {activeTab === 'upload' && (
                  <div className="mt-3 space-y-3">
                    <input
                      ref={sigFileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleProcessImage(file, 'signature');
                      }}
                    />

                    {/* Preview box */}
                    <div className="w-full h-28 border-2 border-dashed border-slate-300 rounded-lg flex items-center justify-center bg-slate-50 p-2 overflow-hidden relative">
                      {signatureUrl ? (
                        <img
                          src={signatureUrl}
                          alt="Signature numérique"
                          className="max-h-full max-w-full object-contain filter contrast-125"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="text-center text-slate-400">
                          <PenTool className="w-6 h-6 mx-auto mb-1 opacity-40" />
                          <span className="text-[10px]">Aucune signature importée</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => sigFileInputRef.current?.click()}
                        className="flex-1 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Importer Signature</span>
                      </button>

                      {signatureUrl && (
                        <button
                          type="button"
                          onClick={() => setSignatureUrl(undefined)}
                          className="p-2 rounded-lg border border-slate-300 text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Supprimer la signature"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Draw Mode */}
                {activeTab === 'draw' && (
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center gap-2 text-[10px]">
                      <span className="text-slate-600 font-semibold">Encre :</span>
                      <button
                        type="button"
                        onClick={() => setInkColor('#1e3a8a')}
                        className={`px-2 py-0.5 rounded border font-semibold cursor-pointer ${
                          inkColor === '#1e3a8a' ? 'bg-blue-900 text-white border-blue-900' : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        Bleu officiel
                      </button>
                      <button
                        type="button"
                        onClick={() => setInkColor('#0f172a')}
                        className={`px-2 py-0.5 rounded border font-semibold cursor-pointer ${
                          inkColor === '#0f172a' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        Noir
                      </button>
                    </div>
                    <div className="border-2 border-slate-300 rounded-lg bg-white keep-white overflow-hidden relative">
                      <canvas
                        ref={canvasRef}
                        width={520}
                        height={160}
                        className="w-full h-28 touch-none cursor-crosshair bg-white keep-white block"
                        onPointerDown={startDrawing}
                        onPointerMove={draw}
                        onPointerUp={stopDrawing}
                        onPointerCancel={stopDrawing}
                      />
                      <span className="absolute bottom-1 right-2 text-[9px] text-slate-400 pointer-events-none">
                        Signez au doigt ou à la souris
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={clearCanvas}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100 flex items-center gap-1 text-[11px] cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Effacer</span>
                      </button>
                      <button
                        type="button"
                        onClick={saveDrawnSignature}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-1 text-[11px] cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Valider & Conserver</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Vault Mode */}
                {activeTab === 'vault' && (
                  <div className="mt-3 space-y-2 max-h-44 overflow-y-auto pr-1">
                    {savedVault.length === 0 ? (
                      <div className="p-4 rounded-lg border border-dashed border-slate-300 bg-slate-50 text-center text-slate-500">
                        <BookmarkCheck className="w-5 h-5 mx-auto mb-1 opacity-50" />
                        <p className="text-[11px]">Aucune signature conservée pour le moment.</p>
                      </div>
                    ) : (
                      savedVault.map((item) => (
                        <div
                          key={item.id}
                          className={`p-2 rounded-lg border flex items-center justify-between gap-2 ${
                            signatureUrl === item.dataUrl ? 'border-amber-500 bg-amber-50/40' : 'border-slate-200 bg-slate-50'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setSignatureUrl(item.dataUrl);
                              setFeedback({ type: 'success', message: `Signature « ${item.label} » activée.` });
                            }}
                            className="flex items-center gap-2 flex-1 min-w-0 text-left cursor-pointer"
                          >
                            <img
                              src={item.dataUrl}
                              alt={item.label}
                              className="h-8 w-16 object-contain bg-white rounded border border-slate-200 p-0.5 shrink-0"
                            />
                            <div className="min-w-0">
                              <span className="font-bold text-slate-800 block truncate text-[11px]">{item.label}</span>
                              <span className="text-[10px] text-slate-500 block truncate">{item.roleOrOwner}</span>
                            </div>
                          </button>
                          {item.id !== 'official-primary' && (
                            <button
                              type="button"
                              onClick={() => {
                                const next = SignatureService.deleteSavedSignature(item.id);
                                setSavedVault(next);
                              }}
                              className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                              title="Supprimer du répertoire"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* 2. TAMPON NUMÉRIQUE / CACHET OFFICIEL */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-white flex flex-col justify-between shadow-xs">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                    <Stamp className="w-4 h-4 text-amber-600" />
                    Tampon Numérique / Cachet
                  </span>
                  {stampUrl && (
                    <span className="text-[11px] font-bold text-amber-800 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" />
                      Actif
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-slate-500 mt-1">
                  Importez le cachet rond ou rectangulaire de l'église (format PNG avec fond transparent pour un rendu réaliste).
                </p>

                <div className="mt-3 space-y-3">
                  <input
                    ref={stampFileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleProcessImage(file, 'stamp');
                    }}
                  />

                  {/* Stamp preview */}
                  <div className="w-full h-28 border-2 border-dashed border-slate-300 rounded-lg flex items-center justify-center bg-slate-50 p-2 overflow-hidden relative">
                    {stampUrl ? (
                      <div className="relative flex items-center justify-center">
                        <img
                          src={stampUrl}
                          alt="Tampon numérique"
                          className="max-h-24 max-w-24 object-contain filter contrast-125 opacity-90 rotate-[-4deg]"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    ) : (
                      <div className="text-center text-slate-400">
                        <Stamp className="w-6 h-6 mx-auto mb-1 opacity-40 text-amber-600" />
                        <span className="text-[10px]">Aucun tampon officiel importé</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => stampFileInputRef.current?.click()}
                      className="flex-1 py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Importer</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const generated = generateStandardRoleStamp({
                          role: 'pasteur',
                          config,
                          customMention: 'DIRECTION PASTORALE',
                        });
                        if (generated) {
                          setStampUrl(generated);
                          setFeedback({ type: 'success', message: 'Tampon numérique standard « DIRECTION PASTORALE » généré !' });
                        }
                      }}
                      className="py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                      title="Générer automatiquement un cachet officiel haute résolution"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Générer Standard</span>
                    </button>

                    {stampUrl && (
                      <button
                        type="button"
                        onClick={() => setStampUrl(undefined)}
                        className="p-2 rounded-lg border border-slate-300 text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Supprimer le tampon"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Aperçu combiné du Visa Officiel */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
            <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-slate-500" />
              Aperçu en situation sur les documents officiels
            </span>

            <div className="p-4 bg-white rounded-lg border border-slate-300 max-w-sm mx-auto text-center space-y-2 relative overflow-hidden">
              <div className="text-[10px] font-bold uppercase text-slate-900 border-b border-slate-200 pb-1">
                Visa & Sceau de la Direction Pastorale
              </div>

              <div className="h-20 relative flex items-center justify-center">
                {stampUrl && (
                  <img
                    src={stampUrl}
                    alt="Cachet"
                    className="absolute right-4 w-18 h-18 object-contain opacity-85 rotate-[-8deg] pointer-events-none"
                    referrerPolicy="no-referrer"
                  />
                )}
                {signatureUrl ? (
                  <img
                    src={signatureUrl}
                    alt="Signature"
                    className="max-h-16 max-w-[180px] object-contain relative z-10"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="text-[10px] text-slate-400 italic">
                    (Emplacement Signature Pastorale)
                  </div>
                )}
              </div>

              <div className="text-[9px] font-bold text-slate-700 pt-1 border-t border-slate-200">
                {signatoryTitle || `${config.leadPastor} - Pasteur Principal`}
              </div>
              <div className="text-[8px] text-slate-500">
                {config.churchName} ({config.acronym})
              </div>
            </div>
          </div>

          {/* 3. SIGNATURES & TAMPONS PAR SERVICE / COLLABORATEUR */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                <Users className="w-4 h-4 text-indigo-600" />
                Signatures & Tampons Séparés par Service (Collaborateurs vs Pasteur)
              </span>
              <span className="text-[10px] text-slate-500">
                Chaque rôle signe uniquement ses documents propres
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {(['tresorier', 'secretariat', 'gestionnaire_biens', 'protocole', 'communication', 'missionnaire', 'pasteur_annexe', 'pasteur'] as UserRole[]).map(
                (r) => {
                  const sig = SignatureService.resolveRoleSignature(r, config);
                  const stamp = SignatureService.resolveRoleStamp(r, config);
                  const collab = SignatureService.resolveCollaboratorForRole(r);
                  const linkedMember = SignatureService.findLinkedMemberForCollaborator(collab);
                  const mention = SignatureService.getRoleStampMention(r, collab);
                  const docsHint: Record<string, string> = {
                    tresorier: 'Reçus, Dîmes & Caisse',
                    secretariat: 'Visa administratif Fiches',
                    gestionnaire_biens: 'Bons sortie & Prêts/Locations',
                    protocole: 'Effectifs Rapport Hebdo',
                    communication: 'Suivi & Visites',
                    missionnaire: 'Actes pastoraux & Mission (Accès complet)',
                    pasteur_annexe: 'Actes pastoraux & Annexe (Accès complet)',
                    pasteur: 'Diplômes, Baptêmes, Dédicaces, Cartes',
                  };

                  return (
                    <div
                      key={r}
                      className="p-2.5 rounded-xl bg-white border border-slate-200 flex flex-col justify-between gap-2 shadow-2xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-bold text-[11px] text-slate-900 truncate">{mention}</p>
                          <p className="text-[10px] text-slate-600 truncate">
                            {collab?.name || (r === 'pasteur' ? config.leadPastor : 'Poste / Service')}
                          </p>
                          <p className="text-[9px] text-indigo-700 font-medium truncate">
                            {docsHint[r] || 'Documents du service'}
                          </p>
                        </div>
                        <img
                          src={stamp}
                          alt={mention}
                          className="h-10 w-10 object-contain shrink-0 bg-slate-50 rounded border border-slate-100 p-0.5"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                        {sig ? (
                          <div className="flex items-center gap-1 text-[10px] text-emerald-700 font-bold truncate">
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                            <span className="truncate">
                              {!collab?.signatureUrl && linkedMember?.signatureUrl ? 'Signé (Membre)' : 'Signé'}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-amber-700 font-semibold">Non signé</span>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingRole(r)}
                          className="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-bold text-[10px] cursor-pointer shrink-0"
                        >
                          Configurer
                        </button>
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 px-6 py-3.5 border-t border-slate-200 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            <FileCheck className="w-4 h-4" />
            <span>Enregistrer & Conserver</span>
          </button>
        </div>
      </div>

      {editingRole && (
        <CollaboratorSignatureStampModal
          isOpen={Boolean(editingRole)}
          onClose={() => setEditingRole(null)}
          config={config}
          onUpdateConfig={(nextCfg) => onSaveConfig(nextCfg)}
          role={editingRole}
          collaborator={SignatureService.resolveCollaboratorForRole(editingRole)}
          onSaved={() => {
            setFeedback({
              type: 'success',
              message: `Signature & tampon « ${ROLE_STAMP_DEFAULTS[editingRole]?.mention || editingRole} » enregistrés !`,
            });
          }}
        />
      )}
    </div>
  );
};
