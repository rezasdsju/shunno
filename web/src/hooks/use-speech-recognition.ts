"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

export type SpeechLanguage = "bn-BD" | "en-US";

type SpeechRecognitionResultItem = {
  transcript: string;
  confidence: number;
};

type SpeechRecognitionResultLike = {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionResultItem | undefined;
};

type SpeechRecognitionResultListLike = {
  readonly length: number;
  [index: number]: SpeechRecognitionResultLike | undefined;
};

type SpeechRecognitionEventLike = Event & {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
};

type SpeechRecognitionErrorEventLike = Event & {
  readonly error: string;
  readonly message?: string;
};

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: ((event: Event) => void) | null;
  onend: ((event: Event) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

type SpeechWindow = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") {
    return null;
  }
  const win = window as SpeechWindow;
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function subscribeNoop() {
  return () => {};
}

function getClientSpeechSupport(): boolean {
  return getSpeechRecognitionConstructor() !== null;
}

function getServerSpeechSupport(): boolean {
  return false;
}

export function appendRecognizedText(existing: string, spoken: string): string {
  const cleaned = spoken.trim();
  if (!cleaned) {
    return existing;
  }
  if (!existing.trim()) {
    return cleaned;
  }
  if (/\s$/.test(existing)) {
    return `${existing}${cleaned}`;
  }
  return `${existing} ${cleaned}`;
}

function getErrorMessage(errorCode: string, lang: SpeechLanguage): string {
  const isBn = lang === "bn-BD";
  switch (errorCode) {
    case "not-allowed":
    case "service-not-allowed":
      return isBn
        ? "মাইক্রোফোন ব্যবহারের অনুমতি দেওয়া হয়নি। ব্রাউজার সেটিংস থেকে মাইক্রোফোন অনুমতি দিন।"
        : "Microphone permission was denied. Please allow microphone access in your browser settings.";
    case "audio-capture":
      return isBn
        ? "কোনো মাইক্রোফোন পাওয়া যায়নি। মাইক্রোফোন সংযুক্ত আছে কিনা যাচাই করুন।"
        : "No microphone was detected. Please connect a microphone and try again.";
    case "no-speech":
      return isBn
        ? "কোনো কথা শনাক্ত করা যায়নি। আবার চেষ্টা করুন।"
        : "No speech was detected. Please try speaking again.";
    case "network":
      return isBn
        ? "ভয়েস শনাক্তকরণে নেটওয়ার্ক সমস্যা হয়েছে। ইন্টারনেট সংযোগ পরীক্ষা করুন।"
        : "A network error occurred during speech recognition. Please check your connection.";
    default:
      return isBn
        ? "ভয়েস ইনপুট চালু করা যায়নি। ম্যানুয়ালি টাইপ করতে পারেন।"
        : "Voice input could not be completed. You can continue typing manually.";
  }
}

export type UseSpeechRecognitionResult = {
  isSupported: boolean;
  language: SpeechLanguage;
  setLanguage: (lang: SpeechLanguage) => void;
  activeFieldId: string | null;
  isListening: boolean;
  interimTranscript: string;
  error: string | null;
  start: (fieldId: string, onFinalText: (text: string) => void) => void;
  stop: () => void;
  toggle: (fieldId: string, onFinalText: (text: string) => void) => void;
  clearError: () => void;
};

export function useSpeechRecognition(
  defaultLanguage: SpeechLanguage = "bn-BD",
): UseSpeechRecognitionResult {
  const isSupported = useSyncExternalStore(
    subscribeNoop,
    getClientSpeechSupport,
    getServerSpeechSupport,
  );

  const [language, setLanguageState] = useState<SpeechLanguage>(defaultLanguage);
  const [activeFieldId, setActiveFieldId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const callbackRef = useRef<((text: string) => void) | null>(null);
  const activeFieldRef = useRef<string | null>(null);
  const sessionIdRef = useRef(0);

  const stop = useCallback(() => {
    const instance = recognitionRef.current;
    recognitionRef.current = null;
    callbackRef.current = null;
    activeFieldRef.current = null;
    if (instance) {
      try {
        instance.stop();
      } catch {
        // Ignore errors if already stopped
      }
    }
    setIsListening(false);
    setActiveFieldId(null);
    setInterimTranscript("");
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const start = useCallback(
    (fieldId: string, onFinalText: (text: string) => void) => {
      const SpeechCtor = getSpeechRecognitionConstructor();
      if (!SpeechCtor) {
        setError(
          language === "bn-BD"
            ? "আপনার ব্রাউজার Web Speech API (ভয়েস ইনপুট) সাপোর্ট করে না। অনুগ্রহ করে Chrome বা Edge ব্যবহার করুন।"
            : "Your browser does not support the Web Speech API. Please try Chrome or Edge, or type manually.",
        );
        return;
      }

      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore abort errors
        }
        recognitionRef.current = null;
      }

      const currentSession = ++sessionIdRef.current;
      callbackRef.current = onFinalText;
      activeFieldRef.current = fieldId;
      setError(null);
      setInterimTranscript("");

      let instance: SpeechRecognitionInstance;
      try {
        instance = new SpeechCtor();
      } catch {
        setError(getErrorMessage("unknown", language));
        setIsListening(false);
        setActiveFieldId(null);
        return;
      }

      instance.lang = language;
      instance.continuous = true;
      instance.interimResults = true;
      instance.maxAlternatives = 1;

      instance.onstart = () => {
        if (sessionIdRef.current !== currentSession) return;
        setActiveFieldId(fieldId);
        setIsListening(true);
        setError(null);
      };

      instance.onresult = (event: SpeechRecognitionEventLike) => {
        if (sessionIdRef.current !== currentSession) return;
        let finalChunk = "";
        let interimChunk = "";

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const transcript = result?.[0]?.transcript ?? "";
          if (!transcript) continue;
          if (result?.isFinal) {
            finalChunk += transcript;
          } else {
            interimChunk += transcript;
          }
        }

        if (finalChunk.trim() && callbackRef.current) {
          callbackRef.current(finalChunk);
        }
        setInterimTranscript(interimChunk);
      };

      instance.onerror = (event: SpeechRecognitionErrorEventLike) => {
        if (sessionIdRef.current !== currentSession) return;
        if (event.error === "aborted") {
          return;
        }
        setError(getErrorMessage(event.error, language));
        setIsListening(false);
        setActiveFieldId(null);
        setInterimTranscript("");
        recognitionRef.current = null;
        callbackRef.current = null;
        activeFieldRef.current = null;
      };

      instance.onend = () => {
        if (sessionIdRef.current !== currentSession) return;
        setIsListening(false);
        setActiveFieldId(null);
        setInterimTranscript("");
        recognitionRef.current = null;
        callbackRef.current = null;
        activeFieldRef.current = null;
      };

      recognitionRef.current = instance;
      try {
        instance.start();
      } catch {
        recognitionRef.current = null;
        callbackRef.current = null;
        activeFieldRef.current = null;
        setIsListening(false);
        setActiveFieldId(null);
        setError(getErrorMessage("unknown", language));
      }
    },
    [language],
  );

  const toggle = useCallback(
    (fieldId: string, onFinalText: (text: string) => void) => {
      if (isListening && activeFieldRef.current === fieldId) {
        stop();
        return;
      }
      start(fieldId, onFinalText);
    },
    [isListening, start, stop],
  );

  const setLanguage = useCallback(
    (nextLang: SpeechLanguage) => {
      setLanguageState(nextLang);
      setError(null);
      if (recognitionRef.current) {
        stop();
      }
    },
    [stop],
  );

  useEffect(() => {
    return () => {
      sessionIdRef.current += 1;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore abort errors during unmount
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  return {
    isSupported,
    language,
    setLanguage,
    activeFieldId,
    isListening,
    interimTranscript,
    error,
    start,
    stop,
    toggle,
    clearError,
  };
}
