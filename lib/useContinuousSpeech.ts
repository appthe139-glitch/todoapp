"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  0: SpeechRecognitionAlternative;
}

interface SpeechRecognitionResultEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResult;
  };
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface UseContinuousSpeechOptions {
  lang: string;
  onTranscriptChange: (text: string) => void;
  onError?: (message: string) => void;
}

function joinParts(a: string, b: string): string {
  const left = a.trim();
  const right = b.trim();
  if (!left) return right;
  if (!right) return left;
  return `${left} ${right}`;
}

export function useContinuousSpeech({
  lang,
  onTranscriptChange,
  onError,
}: UseContinuousSpeechOptions) {
  const [listening, setListening] = useState(false);
  const [supported] = useState(() => {
    if (typeof window === "undefined") return true;
    const win = window as unknown as {
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
  });

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const userStoppedRef = useRef(true);
  const baseTextRef = useRef("");
  const sessionFinalRef = useRef("");
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const spawnRef = useRef<() => void>(() => {});
  const langRef = useRef(lang);
  const onTranscriptRef = useRef(onTranscriptChange);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  useEffect(() => {
    onTranscriptRef.current = onTranscriptChange;
  }, [onTranscriptChange]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  const stop = useCallback(() => {
    userStoppedRef.current = true;
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore stop errors
    }
    setListening(false);
  }, []);

  const spawnSession = useCallback(() => {
    if (userStoppedRef.current || typeof window === "undefined") return;

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Recognition) return;

    const recognition = new Recognition();
    recognition.lang = langRef.current;
    recognition.interimResults = true;
    recognition.continuous = true;
    sessionFinalRef.current = "";

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const chunk = res[0]?.transcript || "";
        if (res.isFinal) {
          sessionFinalRef.current = joinParts(sessionFinalRef.current, chunk);
        } else {
          interim = joinParts(interim, chunk);
        }
      }
      const full = joinParts(
        joinParts(baseTextRef.current, sessionFinalRef.current),
        interim
      );
      onTranscriptRef.current(full);
    };

    recognition.onerror = (ev) => {
      // Ignore normal silence/abort during continuous listening; onend will auto-resume
      if (ev.error === "no-speech" || ev.error === "aborted") {
        return;
      }
      userStoppedRef.current = true;
      setListening(false);
      onErrorRef.current?.(ev.error);
    };

    recognition.onend = () => {
      baseTextRef.current = joinParts(
        baseTextRef.current,
        sessionFinalRef.current
      );
      sessionFinalRef.current = "";

      if (!userStoppedRef.current) {
        restartTimerRef.current = setTimeout(() => {
          spawnRef.current();
        }, 120);
      } else {
        setListening(false);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      userStoppedRef.current = true;
      setListening(false);
    }
  }, []);

  useEffect(() => {
    spawnRef.current = spawnSession;
  }, [spawnSession]);

  const start = useCallback(
    (initialText = "") => {
      baseTextRef.current = initialText.trim();
      sessionFinalRef.current = "";
      userStoppedRef.current = false;
      setListening(true);
      spawnSession();
    },
    [spawnSession]
  );

  useEffect(() => {
    return () => {
      userStoppedRef.current = true;
      if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  return { listening, supported, start, stop };
}
