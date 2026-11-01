'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

// Web Speech API interface declarations for TypeScript
interface ISpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: {
    length: number;
    item: (index: number) => {
      isFinal: boolean;
      length: number;
      item: (index: number) => { transcript: string; confidence: number };
      [index: number]: { transcript: string; confidence: number };
    };
    [index: number]: {
      isFinal: boolean;
      length: number;
      item: (index: number) => { transcript: string; confidence: number };
      [index: number]: { transcript: string; confidence: number };
    };
  };
}

interface ISpeechRecognitionErrorEvent extends Event {
  error: string;
  message?: string;
}

interface ISpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: ((this: ISpeechRecognition, ev: Event) => void) | null;
  onresult: ((this: ISpeechRecognition, ev: ISpeechRecognitionEvent) => void) | null;
  onerror: ((this: ISpeechRecognition, ev: ISpeechRecognitionErrorEvent) => void) | null;
  onend: ((this: ISpeechRecognition, ev: Event) => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => ISpeechRecognition;
    webkitSpeechRecognition?: new () => ISpeechRecognition;
  }
}

export interface UseSpeechRecognitionOptions {
  lang?: string;
  continuous?: boolean;
  interimResults?: boolean;
  onResult?: (transcript: string, isFinal: boolean) => void;
  onEnd?: () => void;
  onError?: (errorMessage: string, rawCode: string) => void;
}

export function mapSpeechError(error: string): string {
  switch (error) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone permission was denied. Please allow microphone access in your browser.';
    case 'audio-capture':
      return 'No microphone was found or another application is using the microphone.';
    case 'network':
      return 'Speech recognition network connection interrupted. Tap to retry or use AI transcription.';
    case 'no-speech':
      return 'No speech detected. Please speak closer to your microphone.';
    case 'bad-grammar':
      return 'Speech grammar recognition error.';
    default:
      return `Speech recognition notice: ${error}`;
  }
}

export async function transcribeAudioWithAi(
  audioBase64: string,
  options: { mimeType?: string; language?: string; apiKeyOverride?: string } = {}
): Promise<{ success: boolean; transcript: string; titleSuggestion?: string; error?: string }> {
  try {
    const res = await fetch('/api/transcribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        audioBase64,
        mimeType: options.mimeType || 'audio/webm',
        language: options.language || 'en-NG',
        apiKeyOverride: options.apiKeyOverride,
      }),
    });

    if (!res.ok) {
      throw new Error(`Server returned HTTP ${res.status}`);
    }

    const data = await res.json();
    return data;
  } catch (err: unknown) {
    return {
      success: false,
      transcript: '',
      error: err instanceof Error ? err.message : 'Network error during audio transcription.',
    };
  }
}

export function useSpeechRecognition(options: UseSpeechRecognitionOptions = {}) {
  const {
    lang = 'en-NG',
    continuous = true,
    interimResults = true,
    onResult,
    onEnd,
    onError,
  } = options;

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isSupported, setIsSupported] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<ISpeechRecognition | null>(null);
  const isManuallyStoppedRef = useRef(false);
  const hasFatalErrorRef = useRef(false);
  const restartTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognitionCtor =
        window.SpeechRecognition || window.webkitSpeechRecognition;
      setIsSupported(Boolean(SpeechRecognitionCtor));
    }
  }, []);

  const requestMicrophoneAccess = useCallback(async (): Promise<boolean> => {
    if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      setError(null);
      hasFatalErrorRef.current = false;
      return true;
    } catch {
      const msg = 'Microphone permission denied. Please allow microphone access in your browser.';
      setError(msg);
      hasFatalErrorRef.current = true;
      onError?.(msg, 'not-allowed');
      return false;
    }
  }, [onError]);

  const startListening = useCallback(async (customLang?: string) => {
    if (typeof window === 'undefined') return;

    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }

    const SpeechRecognitionCtor =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      const msg =
        'Speech recognition is not natively supported in this browser. You can record audio and use AI transcription!';
      setError(msg);
      hasFatalErrorRef.current = true;
      onError?.(msg, 'not-supported');
      return;
    }

    // Abort previous instance cleanly
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore
      }
    }

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = customLang || lang || 'en-NG';
      recognition.continuous = continuous;
      recognition.interimResults = interimResults;
      recognition.maxAlternatives = 1;

      isManuallyStoppedRef.current = false;
      hasFatalErrorRef.current = false;
      setError(null);

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: ISpeechRecognitionEvent) => {
        let finalChunk = '';
        let interimChunk = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const text = res[0]?.transcript || '';
          if (res.isFinal) {
            finalChunk += text;
          } else {
            interimChunk += text;
          }
        }

        if (finalChunk) {
          setTranscript((prev) => {
            const separator = prev && !prev.endsWith(' ') ? ' ' : '';
            const combined = `${prev}${separator}${finalChunk}`.trim();
            onResult?.(combined, true);
            return combined;
          });
          setInterimTranscript('');
        } else if (interimChunk) {
          setInterimTranscript(interimChunk);
          onResult?.(interimChunk, false);
        }
      };

      recognition.onerror = (event: ISpeechRecognitionErrorEvent) => {
        if (event.error === 'no-speech') {
          // Non-fatal, keep listening
          return;
        }
        if (event.error === 'aborted') {
          return;
        }

        const friendly = mapSpeechError(event.error);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          hasFatalErrorRef.current = true;
          isManuallyStoppedRef.current = true;
          setError(friendly);
          onError?.(friendly, event.error);
        } else if (event.error === 'audio-capture') {
          // Often occurs when MediaRecorder captures mic concurrently
          // Do not crash the entire session, let audio record and fall back to AI transcription
          console.warn('SpeechRecognition audio-capture conflict:', friendly);
        } else {
          setError(friendly);
          onError?.(friendly, event.error);
        }
      };

      recognition.onend = () => {
        // In continuous mode, if user did not stop and no fatal permission failure, restart
        if (continuous && !isManuallyStoppedRef.current && !hasFatalErrorRef.current) {
          restartTimerRef.current = setTimeout(() => {
            if (!isManuallyStoppedRef.current && !hasFatalErrorRef.current && recognitionRef.current) {
              try {
                recognitionRef.current.start();
                return;
              } catch {
                // If restart fails, safely drop to stopped state
              }
            }
            setIsListening(false);
            setInterimTranscript('');
            onEnd?.();
          }, 300);
          return;
        }

        setIsListening(false);
        setInterimTranscript('');
        onEnd?.();
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      const friendly = mapSpeechError(msg);
      setError(friendly);
      onError?.(friendly, 'exception');
      setIsListening(false);
    }
  }, [lang, continuous, interimResults, onResult, onEnd, onError]);

  const stopListening = useCallback(() => {
    isManuallyStoppedRef.current = true;
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const resetTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      isManuallyStoppedRef.current = true;
      if (restartTimerRef.current) {
        clearTimeout(restartTimerRef.current);
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore
        }
      }
    };
  }, []);

  return {
    isListening,
    transcript,
    interimTranscript,
    isSupported,
    error,
    startListening,
    stopListening,
    resetTranscript,
    setTranscript,
    requestMicrophoneAccess,
  };
}
