import React, { useState, useEffect } from 'react';
import { Mic, MicOff, Loader2 } from 'lucide-react';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';

interface VoiceInputButtonProps {
  id?: string;
  onTranscript: (text: string) => void;
  title?: string;
  fieldLabel?: string;
  className?: string;
  appendMode?: boolean;
}

export const VoiceInputButton: React.FC<VoiceInputButtonProps> = ({
  id,
  onTranscript,
  title = "Dicter à la voix (Web Speech API)",
  fieldLabel,
  className = "",
  appendMode = false,
}) => {
  const { isSupported, isListening, startListening, stopListening, error } = useSpeechRecognition();
  const [localFeedback, setLocalFeedback] = useState<string | null>(null);

  const toggleRecording = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isListening) {
      stopListening();
      setLocalFeedback(null);
    } else {
      setLocalFeedback("Parlez maintenant...");
      startListening({
        lang: 'fr-FR',
        continuous: false,
        interimResults: true,
        onResult: (text: string, isFinal: boolean) => {
          if (isFinal && text) {
            onTranscript(text);
            setLocalFeedback(`Capté : "${text}"`);
            setTimeout(() => setLocalFeedback(null), 2500);
          }
        },
        onError: (err) => {
          setLocalFeedback(err);
          setTimeout(() => setLocalFeedback(null), 3500);
        }
      });
    }
  };

  if (!isSupported) {
    return (
      <span 
        title="Web Speech API non disponible sur ce navigateur"
        className="text-slate-400 opacity-40 cursor-not-allowed inline-flex items-center text-[10px]"
      >
        <MicOff className="w-3.5 h-3.5" />
      </span>
    );
  }

  return (
    <div className="relative inline-flex items-center">
      <button
        id={id}
        type="button"
        onClick={toggleRecording}
        title={isListening ? "Arrêter la dictée vocale" : title}
        className={`p-1.5 rounded-lg transition-all flex items-center justify-center cursor-pointer ${
          isListening
            ? 'bg-rose-500 text-white animate-pulse shadow-md ring-2 ring-rose-300'
            : 'text-slate-400 hover:text-amber-600 hover:bg-amber-50 active:scale-95'
        } ${className}`}
      >
        {isListening ? (
          <Mic className="w-3.5 h-3.5 text-white animate-bounce" />
        ) : (
          <Mic className="w-3.5 h-3.5" />
        )}
      </button>

      {/* Floating feedback tooltip when active */}
      {isListening && (
        <span className="absolute -top-7 left-1/2 -translate-x-1/2 bg-rose-900 text-white text-[10px] font-bold px-2 py-0.5 rounded-md whitespace-nowrap shadow-lg z-30 pointer-events-none animate-in fade-in flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" />
          Écoute...
        </span>
      )}

      {localFeedback && !isListening && (
        <span className="absolute -top-7 left-1/2 -translate-x-1/2 bg-slate-900 text-amber-300 text-[10px] font-medium px-2 py-0.5 rounded-md whitespace-nowrap shadow-lg z-30 pointer-events-none animate-in fade-in">
          {localFeedback}
        </span>
      )}
    </div>
  );
};
