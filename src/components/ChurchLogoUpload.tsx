import React, { useState, useRef } from 'react';
import { 
  Upload, 
  Image as ImageIcon, 
  Trash2, 
  RotateCcw, 
  CheckCircle2, 
  AlertCircle,
  Eye,
  Sparkles
} from 'lucide-react';

interface ChurchLogoUploadProps {
  currentLogoUrl?: string;
  onLogoChange: (newLogoUrl: string | undefined) => void;
  title?: string;
  description?: string;
  defaultLogo?: string;
  label?: string;
  badgeDefaultText?: string;
}

export const ChurchLogoUpload: React.FC<ChurchLogoUploadProps> = ({
  currentLogoUrl,
  onLogoChange,
    title = "Logo Officiel de l'Église",
  description = "Ce logo s'affiche sur la barre supérieure, les reçus de trésorerie, les badges, les fiches d'inscription et les attestations.",
  defaultLogo = '/church-logo.svg',
  label = "Logo",
  badgeDefaultText = "Blason par Défaut",
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const displayLogo = currentLogoUrl || defaultLogo;
  const isCustomLogo = Boolean(currentLogoUrl && currentLogoUrl !== defaultLogo && currentLogoUrl !== '/icon.svg');

  // Helper to resize large raster images to max 512x512 while keeping transparency
  const processImageFile = (file: File) => {
    setErrorMsg(null);
    setSuccessMsg(null);

    // Validate type
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Veuillez sélectionner un fichier image valide (PNG, JPG, SVG, WebP).');
      return;
    }

    // Maximum raw file limit check: 10MB
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Le fichier est trop volumineux (maximum 10 Mo).');
      return;
    }

    setIsProcessing(true);

    const reader = new FileReader();

    reader.onload = (event) => {
      const result = event.target?.result as string;

      // If SVG, use directly as data URL to preserve vector quality
      if (file.type.includes('svg')) {
        onLogoChange(result);
        setIsProcessing(false);
        setSuccessMsg('Logo vectoriel SVG importé avec succès !');
        setTimeout(() => setSuccessMsg(null), 3000);
        return;
      }

      // For raster images (PNG, JPEG, WebP), load into an Image and scale down if needed
      const img = new Image();
      img.onload = () => {
        const MAX_DIM = 512;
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

        if (!ctx) {
          onLogoChange(result);
          setIsProcessing(false);
          setSuccessMsg('Logo importé avec succès !');
          return;
        }

        // Draw image onto canvas
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        // Keep PNG format for transparency support
        const mimeType = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
        const optimizedDataUrl = canvas.toDataURL(mimeType, 0.92);

        onLogoChange(optimizedDataUrl);
        setIsProcessing(false);
        setSuccessMsg('Logo importé et optimisé avec succès !');
        setTimeout(() => setSuccessMsg(null), 3500);
      };

      img.onerror = () => {
        setIsProcessing(false);
        setErrorMsg('Impossible de charger cette image. Veuillez essayer avec un autre fichier.');
      };

      img.src = result;
    };

    reader.onerror = () => {
      setIsProcessing(false);
      setErrorMsg('Erreur lors de la lecture du fichier.');
    };

    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processImageFile(file);
    }
    // Reset file input value so selecting the same file again triggers change
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processImageFile(file);
    }
  };

  const handleResetToDefault = () => {
    onLogoChange(defaultLogo);
    setSuccessMsg('Logo réinitialisé au blason officiel par défaut.');
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const handleRemoveLogo = () => {
    onLogoChange('');
    setSuccessMsg('Logo supprimé.');
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  return (
    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-amber-200/80 dark:border-amber-700/40 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-amber-200/60 dark:border-amber-700/30">
        <div>
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <ImageIcon className="w-4 h-4 text-amber-600" />
            {title}
          </h4>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {description}
          </p>
        </div>

        {isCustomLogo ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold border border-emerald-300 w-fit">
            <Sparkles className="w-3 h-3 text-emerald-600" />
            {label} Personnalisé Actif
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-semibold w-fit">
            {badgeDefaultText}
          </span>
        )}
      </div>

      {/* Notifications */}
      {successMsg && (
        <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-2.5 rounded-xl bg-rose-50 text-rose-800 border border-rose-200 text-[11px] flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main interactive area: Drag & Drop + Previews */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        {/* Drop zone and Import Button */}
        <div 
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`md:col-span-7 border-2 border-dashed rounded-2xl p-4 transition-all text-center flex flex-col items-center justify-center gap-2.5 ${
            isDragging 
              ? 'border-amber-500 bg-amber-100/50 scale-[1.01]' 
              : 'border-slate-300 hover:border-amber-400 bg-white'
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
            <Upload className="w-5 h-5 stroke-[2.5]" />
          </div>

          <div>
            <p className="text-xs font-bold text-slate-800">
              Glissez-déposez le fichier image de votre logo ici
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Formats acceptés : PNG avec transparence, JPG, SVG, WebP (max 10 Mo)
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              id="import-church-logo-btn"
              disabled={isProcessing}
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 transition-all shadow-xs active:scale-98 disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>{isProcessing ? 'Optimisation en cours...' : 'Importer le logo'}</span>
            </button>

            {isCustomLogo && (
              <button
                type="button"
                onClick={handleResetToDefault}
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs flex items-center gap-1.5 transition-colors border border-slate-200"
                title="Revenir au blason d'origine"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                <span>Rétablir défaut</span>
              </button>
            )}

            {currentLogoUrl && (
              <button
                type="button"
                onClick={handleRemoveLogo}
                className="px-2.5 py-2 rounded-xl hover:bg-rose-50 text-rose-600 font-semibold text-xs flex items-center gap-1 transition-colors"
                title="Supprimer le logo"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png, image/jpeg, image/jpg, image/webp, image/svg+xml"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {/* Dual Previews: Dark & Light contexts */}
        <div className="md:col-span-5 flex flex-col gap-2">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <Eye className="w-3 h-3" />
            Aperçu en situation réelle
          </span>

          <div className="grid grid-cols-2 gap-2">
            {/* Dark background preview (like Navbar & Badges) */}
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-col items-center justify-center text-center gap-1.5 shadow-inner">
              <div className="w-14 h-14 rounded-xl bg-slate-900 border border-amber-500/30 flex items-center justify-center overflow-hidden p-1">
                {displayLogo ? (
                  <img
                    src={displayLogo}
                    alt="Logo sur fond sombre"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-[10px] text-slate-500">Aucun</span>
                )}
              </div>
              <span className="text-[9px] font-medium text-slate-400">Fond sombre (Menu)</span>
            </div>

            {/* Light background preview (like Reçus & Diplômes) */}
            <div className="p-3 rounded-xl bg-white border border-slate-200 flex flex-col items-center justify-center text-center gap-1.5 shadow-xs">
              <div className="w-14 h-14 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden p-1">
                {displayLogo ? (
                  <img
                    src={displayLogo}
                    alt="Logo sur fond clair"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-[10px] text-slate-400">Aucun</span>
                )}
              </div>
              <span className="text-[9px] font-medium text-slate-500">Fond clair (Reçus)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
