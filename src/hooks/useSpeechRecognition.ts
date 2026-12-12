import { useState, useEffect, useRef, useCallback } from 'react';

export interface SpeechRecognitionHookOptions {
  lang?: string;
  continuous?: boolean;
  interimResults?: boolean;
  onResult?: (transcript: string, isFinal: boolean) => void;
  onError?: (error: string) => void;
}

export function useSpeechRecognition() {
  const [isListening, setIsListening] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<string>('');
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const activeCallbackRef = useRef<((text: string, isFinal: boolean) => void) | null>(null);

  // Check if browser supports Web Speech API
  const isSupported = typeof window !== 'undefined' && 
    (Boolean((window as any).SpeechRecognition) || Boolean((window as any).webkitSpeechRecognition));

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if already stopped
      }
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const startListening = useCallback((options?: SpeechRecognitionHookOptions) => {
    if (!isSupported) {
      const err = "La reconnaissance vocale (Web Speech API) n'est pas supportée par ce navigateur. Utilisez Google Chrome, Microsoft Edge ou Safari.";
      setError(err);
      if (options?.onError) options.onError(err);
      return;
    }

    // Stop existing session if running
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;

    recognition.lang = options?.lang || 'fr-FR';
    recognition.continuous = options?.continuous !== undefined ? options.continuous : false;
    recognition.interimResults = options?.interimResults !== undefined ? options.interimResults : true;
    recognition.maxAlternatives = 1;

    activeCallbackRef.current = options?.onResult || null;

    setError(null);
    setInterimTranscript('');

    recognition.onstart = () => {
      setIsListening(true);
      setError(null);
    };

    recognition.onresult = (event: any) => {
      let finalTranscript = '';
      let currentInterim = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const item = event.results[i];
        if (item.isFinal) {
          finalTranscript += item[0].transcript;
        } else {
          currentInterim += item[0].transcript;
        }
      }

      const cleanFinal = finalTranscript.trim();
      const cleanInterim = currentInterim.trim();

      if (cleanInterim) {
        setInterimTranscript(cleanInterim);
      }

      if (cleanFinal) {
        setTranscript((prev) => (prev ? `${prev} ${cleanFinal}` : cleanFinal));
        setInterimTranscript('');
        if (activeCallbackRef.current) {
          activeCallbackRef.current(cleanFinal, true);
        }
      } else if (cleanInterim && activeCallbackRef.current) {
        activeCallbackRef.current(cleanInterim, false);
      }
    };

    recognition.onerror = (event: any) => {
      let msg = "Erreur de reconnaissance vocale.";
      if (event.error === 'not-allowed') {
        msg = "Accès au microphone refusé. Veuillez autoriser le microphone dans votre navigateur.";
      } else if (event.error === 'no-speech') {
        msg = "Aucune parole détectée. Veuillez parler plus près du microphone.";
      } else if (event.error === 'network') {
        msg = "Erreur réseau lors de la reconnaissance vocale.";
      } else if (event.error === 'aborted') {
        // Normal stop/abort
        setIsListening(false);
        return;
      }
      setError(msg);
      setIsListening(false);
      if (options?.onError) options.onError(msg);
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimTranscript('');
    };

    try {
      recognition.start();
    } catch (err: any) {
      setError(err?.message || "Impossible de démarrer la reconnaissance vocale.");
      setIsListening(false);
    }
  }, [isSupported]);

  const resetTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
    setError(null);
  }, []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    transcript,
    interimTranscript,
    error,
    startListening,
    stopListening,
    resetTranscript,
  };
}
