import React, { useState, useRef } from 'react';
import { Camera, Upload, Trash2, User, AlertCircle, Sparkles } from 'lucide-react';

interface MemberPhotoUploadProps {
  currentPhotoUrl?: string;
  firstName: string;
  lastName: string;
  avatarBg?: string;
  onPhotoChange: (photoUrl: string | undefined) => void;
  size?: 'md' | 'lg';
}

export const MemberPhotoUpload: React.FC<MemberPhotoUploadProps> = ({
  currentPhotoUrl,
  firstName,
  lastName,
  avatarBg = 'bg-blue-600',
  onPhotoChange,
  size = 'md',
}) => {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const initials = `${firstName.trim().charAt(0) || 'M'}${lastName.trim().charAt(0) || 'I'}`.toUpperCase();

  const processPhotoFile = (file: File) => {
    setErrorMsg(null);

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Veuillez sélectionner un fichier image valide (JPG, PNG, WebP).');
      return;
    }

    if (file.size > 12 * 1024 * 1024) {
      setErrorMsg('Image trop volumineuse (max 12 Mo).');
      return;
    }

    setIsProcessing(true);

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      const img = new Image();

      img.onload = () => {
        // We crop/square the photo around the center and scale to 320x320 for optimal ID photo storage
        const TARGET_SIZE = 320;
        const canvas = document.createElement('canvas');
        canvas.width = TARGET_SIZE;
        canvas.height = TARGET_SIZE;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          onPhotoChange(result);
          setIsProcessing(false);
          return;
        }

        // Center-crop calculation (ID photo aspect)
        const minSide = Math.min(img.width, img.height);
        const startX = (img.width - minSide) / 2;
        const startY = (img.height - minSide) / 2;

        ctx.drawImage(
          img,
          startX,
          startY,
          minSide,
          minSide,
          0,
          0,
          TARGET_SIZE,
          TARGET_SIZE
        );

        // Export as JPEG with 0.88 quality for compact, high-definition identity portraits (~30KB)
        const optimizedUrl = canvas.toDataURL('image/jpeg', 0.88);
        onPhotoChange(optimizedUrl);
        setIsProcessing(false);
      };

      img.onerror = () => {
        setIsProcessing(false);
        setErrorMsg('Impossible de traiter cette photo.');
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
      processPhotoFile(file);
    }
    if (e.target) {
      e.target.value = '';
    }
  };

  const dimensionClass = size === 'lg' ? 'w-28 h-28 sm:w-32 sm:h-32' : 'w-20 h-20 sm:w-24 sm:h-24';
  const textClass = size === 'lg' ? 'text-3xl' : 'text-xl';

  return (
    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
      {/* Photo Avatar Preview */}
      <div className="relative group shrink-0">
        <div 
          className={`${dimensionClass} rounded-2xl overflow-hidden shadow-md border-2 border-amber-500/40 bg-slate-200 flex items-center justify-center relative`}
        >
          {currentPhotoUrl ? (
            <img
              src={currentPhotoUrl}
              alt={`${firstName} ${lastName}`}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className={`w-full h-full ${avatarBg} text-white flex items-center justify-center font-serif font-bold ${textClass}`}>
              {initials}
            </div>
          )}

          {isProcessing && (
            <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center text-white text-[10px] font-medium p-1 text-center">
              Traitement...
            </div>
          )}
        </div>

        {/* Floating status badge */}
        {currentPhotoUrl && (
          <div 
            title="Photo d'identité enregistrée" 
            className="absolute -bottom-1 -right-1 p-1 bg-emerald-600 text-white rounded-full shadow-md"
          >
            <Sparkles className="w-3 h-3" />
          </div>
        )}
      </div>

      {/* Control Buttons & Instructions */}
      <div className="space-y-2 flex-1 text-center sm:text-left">
        <div>
          <label className="text-xs font-bold text-slate-900 flex items-center justify-center sm:justify-start gap-1.5">
            <Camera className="w-3.5 h-3.5 text-amber-600" />
            Photo d'Identité du Membre
          </label>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Ajoutez une photo pour le trombinoscope, le profil paroissial et le badge officiel.
          </p>
        </div>

        {errorMsg && (
          <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
          {/* File Picker Button (Gallery / Files) */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isProcessing}
            className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs active:scale-98 disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>{currentPhotoUrl ? 'Changer la photo' : 'Importer photo'}</span>
          </button>

          {/* Camera Capture Button (Smartphone Camera) */}
          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            disabled={isProcessing}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold text-xs flex items-center gap-1.5 transition-all border border-slate-700 disabled:opacity-50"
            title="Prendre une photo directement avec l'appareil photo du téléphone"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Prendre photo</span>
          </button>

          {/* Delete Photo Button */}
          {currentPhotoUrl && (
            <button
              type="button"
              onClick={() => onPhotoChange(undefined)}
              className="px-2.5 py-1.5 rounded-xl hover:bg-rose-100 text-rose-700 font-medium text-xs flex items-center gap-1 transition-colors"
              title="Supprimer la photo"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Retirer</span>
            </button>
          )}
        </div>

        {/* Hidden inputs */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png, image/jpeg, image/jpg, image/webp"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Dedicated camera capture input for mobile devices */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="user"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>
    </div>
  );
};
