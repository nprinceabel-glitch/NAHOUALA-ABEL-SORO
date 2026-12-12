import React, { useRef, useState, useEffect } from 'react';
import {
  PenTool,
  Upload,
  RotateCcw,
  CheckCircle2,
  Trash2,
  BookmarkCheck,
  AlertCircle,
} from 'lucide-react';
import { ChurchConfig, SavedSignatureItem } from '../types';
import { SignatureService } from '../services/signatureService';

interface SignaturePadBoxProps {
  value?: string;
  onChange: (signatureUrl: string | undefined) => void;
  config?: ChurchConfig;
  onUpdateConfig?: (updated: ChurchConfig) => void;
  ownerLabel?: string;
  ownerRole?: string;
  allowVaultSave?: boolean;
  showVaultPicker?: boolean;
  compact?: boolean;
  helperText?: string;
}

export const SignaturePadBox: React.FC<SignaturePadBoxProps> = ({
  value,
  onChange,
  config,
  onUpdateConfig,
  ownerLabel = 'Signature du Fidèle',
  ownerRole = 'Membre',
  allowVaultSave = true,
  showVaultPicker = true,
  compact = false,
  helperText,
}) => {
  const [mode, setMode] = useState<'draw' | 'upload' | 'saved'>(value ? 'saved' : 'draw');
  const [inkColor, setInkColor] = useState<'#1e3a8a' | '#0f172a'>('#1e3a8a');
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawnStroke, setHasDrawnStroke] = useState(false);
  const [removeWhiteBg, setRemoveWhiteBg] = useState(true);
  const [saveToVault, setSaveToVault] = useState(true);
  const [customVaultLabel, setCustomVaultLabel] = useState(ownerLabel);
  const [savedList, setSavedList] = useState<SavedSignatureItem[]>(() =>
    SignatureService.getSavedSignatures(config)
  );
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSavedList(SignatureService.getSavedSignatures(config));
  }, [config]);

  useEffect(() => {
    setCustomVaultLabel(ownerLabel);
  }, [ownerLabel]);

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

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getCanvasPoint(e);
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = inkColor;
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
    setHasDrawnStroke(true);
    setFeedback(null);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCanvasPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
    setIsDrawing(false);
    if (canvas) {
      const trimmed = SignatureService.exportTrimmedCanvasPng(canvas);
      if (trimmed) {
        onChange(trimmed);
      }
    }
  };

  const handleClearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawnStroke(false);
    setFeedback(null);
  };

  const applyAndPersistSignature = (dataUrl: string, successText: string) => {
    onChange(dataUrl);
    if (allowVaultSave && saveToVault) {
      SignatureService.saveSignatureToVault(
        {
          label: customVaultLabel || ownerLabel,
          roleOrOwner: ownerRole,
          dataUrl,
        },
        onUpdateConfig
      );
      setSavedList(SignatureService.getSavedSignatures());
    }
    setFeedback({ type: 'success', text: successText });
  };

  const handleValidateDrawn = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const trimmed = SignatureService.exportTrimmedCanvasPng(canvas);
    if (!trimmed) {
      if (value) {
        applyAndPersistSignature(
          value,
          saveToVault && allowVaultSave
            ? 'Signature enregistrée et conservée pour les prochains documents.'
            : 'Signature appliquée avec succès.'
        );
        return;
      }
      setFeedback({ type: 'error', text: 'Veuillez tracer votre signature avant de valider.' });
      return;
    }
    applyAndPersistSignature(
      trimmed,
      saveToVault && allowVaultSave
        ? 'Signature enregistrée et conservée pour les prochains documents.'
        : 'Signature appliquée avec succès.'
    );
    setHasDrawnStroke(false);
  };

  const handleFileSelected = async (file: File) => {
    try {
      const dataUrl = await SignatureService.processUploadedSignature(file, removeWhiteBg);
      applyAndPersistSignature(dataUrl, 'Image de signature importée et conservée.');
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Erreur lors de l’importation.' });
    }
  };

  const handleDeleteVaultItem = (id: string) => {
    const next = SignatureService.deleteSavedSignature(id, onUpdateConfig);
    setSavedList(next);
  };

  return (
    <div className="space-y-3">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
          <button
            type="button"
            onClick={() => setMode('draw')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              mode === 'draw' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PenTool className="w-3.5 h-3.5 text-blue-700" />
            <span>Signer à l'écran</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              mode === 'upload' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Upload className="w-3.5 h-3.5 text-amber-700" />
            <span>Importer une image</span>
          </button>

          {showVaultPicker && (
            <button
              type="button"
              onClick={() => setMode('saved')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                mode === 'saved' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookmarkCheck className="w-3.5 h-3.5 text-emerald-700" />
              <span>Conservées ({savedList.length})</span>
            </button>
          )}
        </div>

        {value && (
          <button
            type="button"
            onClick={() => {
              onChange(undefined);
              setFeedback(null);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Retirer</span>
          </button>
        )}
      </div>

      {helperText && (
        <p className="text-[11px] text-slate-600 leading-relaxed">{helperText}</p>
      )}

      {/* Current Active Signature Preview */}
      {value && (
        <div className="p-3 rounded-xl bg-white border border-emerald-300 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-14 w-36 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center p-1.5 shrink-0">
              <img
                src={value}
                alt="Signature enregistrée"
                className="max-h-full max-w-full object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-bold text-emerald-800 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Signature active & conservée</span>
              </span>
              <span className="text-[11px] text-slate-500 block">
                Prête pour les fiches, cartes, certificats et documents officiels.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`px-3 py-2 rounded-lg text-[11px] flex items-center gap-2 border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-600" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* MODE 1: DRAW ON CANVAS */}
      {mode === 'draw' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-[11px] text-slate-600">
              <span className="font-semibold">Encre :</span>
              <button
                type="button"
                onClick={() => setInkColor('#1e3a8a')}
                className={`px-2 py-0.5 rounded border text-[11px] font-semibold cursor-pointer ${
                  inkColor === '#1e3a8a'
                    ? 'bg-blue-900 text-white border-blue-900'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                Bleu officiel
              </button>
              <button
                type="button"
                onClick={() => setInkColor('#0f172a')}
                className={`px-2 py-0.5 rounded border text-[11px] font-semibold cursor-pointer ${
                  inkColor === '#0f172a'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                Noir
              </button>
            </div>
            <span className="text-[11px] text-slate-500">
              Signez au doigt, stylet ou souris ci-dessous
            </span>
          </div>

          <div className="rounded-xl border-2 border-slate-300 bg-white keep-white overflow-hidden relative shadow-xs">
            <canvas
              ref={canvasRef}
              width={560}
              height={compact ? 140 : 180}
              className={`w-full ${compact ? 'h-32' : 'h-40'} touch-none cursor-crosshair bg-white keep-white block`}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
            />
            <div className="absolute bottom-3 left-6 right-6 border-b border-dashed border-slate-300 pointer-events-none" />
            {!hasDrawnStroke && (
              <span className="absolute inset-0 flex items-center justify-center text-xs text-slate-400 pointer-events-none select-none">
                Zone de signature manuscrite
              </span>
            )}
          </div>

          {allowVaultSave && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
              <label className="flex items-center gap-2 text-[11px] font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveToVault}
                  onChange={(e) => setSaveToVault(e.target.checked)}
                  className="w-3.5 h-3.5 accent-amber-600 rounded"
                />
                <span>Conserver dans le répertoire pour d'autres documents</span>
              </label>
              {saveToVault && (
                <input
                  type="text"
                  value={customVaultLabel}
                  onChange={(e) => setCustomVaultLabel(e.target.value)}
                  placeholder="Nom / libellé de la signature"
                  className="px-2.5 py-1 rounded-md border border-slate-300 bg-white text-[11px] text-slate-800 sm:w-52"
                />
              )}
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleClearCanvas}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Effacer le tracé</span>
            </button>

            <button
              type="button"
              onClick={handleValidateDrawn}
              className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Valider & Conserver la Signature</span>
            </button>
          </div>
        </div>
      )}

      {/* MODE 2: UPLOAD SIGNATURE IMAGE */}
      {mode === 'upload' && (
        <div className="space-y-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFileSelected(f);
              if (e.target) e.target.value = '';
            }}
          />

          <label className="flex items-center gap-2 text-[11px] font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={removeWhiteBg}
              onChange={(e) => setRemoveWhiteBg(e.target.checked)}
              className="w-3.5 h-3.5 accent-amber-600 rounded"
            />
            <span>Rendre automatiquement le fond papier blanc transparent</span>
          </label>

          {allowVaultSave && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-[11px] font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveToVault}
                  onChange={(e) => setSaveToVault(e.target.checked)}
                  className="w-3.5 h-3.5 accent-amber-600 rounded"
                />
                <span>Conserver dans le répertoire réutilisable</span>
              </label>
              {saveToVault && (
                <input
                  type="text"
                  value={customVaultLabel}
                  onChange={(e) => setCustomVaultLabel(e.target.value)}
                  placeholder="Nom / libellé"
                  className="px-2.5 py-1 rounded-md border border-slate-300 bg-white text-[11px] text-slate-800 sm:w-52"
                />
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xs"
          >
            <Upload className="w-4 h-4" />
            <span>Choisir une photo ou image de signature (PNG / JPG / SVG)</span>
          </button>
        </div>
      )}

      {/* MODE 3: SAVED SIGNATURES VAULT */}
      {mode === 'saved' && showVaultPicker && (
        <div className="space-y-2">
          {savedList.length === 0 ? (
            <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center space-y-2">
              <p className="text-xs text-slate-600 font-medium">
                Aucune signature conservée dans le répertoire pour le moment.
              </p>
              <button
                type="button"
                onClick={() => setMode('draw')}
                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
              >
                Signer maintenant
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-52 overflow-y-auto pr-1">
              {savedList.map((item) => {
                const isSelected = value === item.dataUrl;
                return (
                  <div
                    key={item.id}
                    className={`p-2.5 rounded-xl border transition-all flex items-center justify-between gap-2 bg-white ${
                      isSelected
                        ? 'border-amber-500 ring-2 ring-amber-400/40'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onChange(item.dataUrl);
                        setFeedback({ type: 'success', text: `Signature « ${item.label} » appliquée.` });
                      }}
                      className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <div className="w-20 h-11 rounded-md border border-slate-200 bg-slate-50 flex items-center justify-center p-1 shrink-0">
                        <img
                          src={item.dataUrl}
                          alt={item.label}
                          className="max-h-full max-w-full object-contain"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-slate-900 block truncate">
                          {item.label}
                        </span>
                        <span className="text-[10px] text-slate-500 block truncate">
                          {item.roleOrOwner || 'Signataire'}
                        </span>
                      </div>
                    </button>
                    {item.id !== 'official-primary' && (
                      <button
                        type="button"
                        onClick={() => handleDeleteVaultItem(item.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                        title="Supprimer du répertoire"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
