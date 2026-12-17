"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Sparkles, X, Check, Loader2 } from "lucide-react";
import { COPY } from "@/lib/i18n";
import { Language, ParsedVoiceItem } from "@/lib/types";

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

interface SpeechRecognitionResultEvent {
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: { transcript: string };
    };
  };
}

interface VoiceMicModalProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  partnerSharePercent: number;
  onSaveItems: (items: ParsedVoiceItem[]) => Promise<void>;
}

export function VoiceMicModal({
  open,
  onClose,
  language,
  partnerSharePercent,
  onSaveItems,
}: VoiceMicModalProps) {
  const t = COPY[language].voice;
  const [speechLang, setSpeechLang] = useState<"hi-IN" | "en-IN">(
    language === "hi" ? "hi-IN" : "en-IN"
  );
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [parsedItems, setParsedItems] = useState<ParsedVoiceItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [speechSupported, setSpeechSupported] = useState(() => {
    if (typeof window === "undefined") return true;
    const win = window as unknown as {
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
  });
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    if (!open) {
      recognitionRef.current?.stop();
    }
  }, [open]);

  const handleClose = () => {
    recognitionRef.current?.stop();
    setListening(false);
    onClose();
  };

  if (!open) return null;

  const startListening = () => {
    setError(null);
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Recognition) {
      setSpeechSupported(false);
      return;
    }

    const recognition = new Recognition();
    recognition.lang = speechLang;
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onresult = (event) => {
      let combined = "";
      for (let i = 0; i < event.results.length; i++) {
        combined += event.results[i][0].transcript + " ";
      }
      setTranscript(combined.trim());
    };

    recognition.onerror = (ev) => {
      setListening(false);
      if (ev.error !== "aborted") {
        setError(
          language === "hi"
            ? `माइक त्रुटि: ${ev.error}`
            : `Mic error: ${ev.error}`
        );
      }
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  const handleParse = async (inputOverride?: string) => {
    const textToParse = (inputOverride ?? transcript).trim();
    if (!textToParse) return;

    setParsing(true);
    setError(null);
    try {
      const res = await fetch("/api/parse-voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: textToParse }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to parse");
      }
      if (!data.items || data.items.length === 0) {
        setError(
          language === "hi"
            ? "कोई रकम नहीं मिली। कृपया रकम के साथ लिखें या बोलें।"
            : "No amounts detected. Please include an amount."
        );
      } else {
        setParsedItems(data.items);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse");
    } finally {
      setParsing(false);
    }
  };

  const handleConfirmSave = async () => {
    if (parsedItems.length === 0) return;
    setSaving(true);
    try {
      await onSaveItems(parsedItems);
      setTranscript("");
      setParsedItems([]);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const samplePhrase =
    language === "hi"
      ? "आज क्लाइंट से 15,000 रुपये आए और 450 रुपये पेट्रोल में खर्च हुए"
      : "Received 15000 from client and spent 450 on petrol";

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/50 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 shadow-2xl border border-stone-200 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              <Sparkles className="h-4 w-4" />
            </span>
            <h3 className="font-semibold text-stone-900">
              {language === "hi" ? "वॉइस हिसाब (Voice Ledger)" : "Voice Expense & Income"}
            </h3>
          </div>
          <button
            onClick={handleClose}
            className="rounded-full p-1.5 text-stone-500 hover:bg-stone-100"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Speech Language Toggle */}
        <div className="flex items-center justify-between mb-4 rounded-xl bg-stone-100 p-1">
          <button
            type="button"
            onClick={() => setSpeechLang("hi-IN")}
            className={`flex-1 rounded-lg py-1.5 text-xs font-medium transition ${
              speechLang === "hi-IN"
                ? "bg-white text-stone-900 shadow-xs"
                : "text-stone-600"
            }`}
          >
            हिन्दी (hi-IN)
          </button>
          <button
            type="button"
            onClick={() => setSpeechLang("en-IN")}
            className={`flex-1 rounded-lg py-1.5 text-xs font-medium transition ${
              speechLang === "en-IN"
                ? "bg-white text-stone-900 shadow-xs"
                : "text-stone-600"
            }`}
          >
            English (en-IN)
          </button>
        </div>

        {/* Mic Button */}
        <div className="flex flex-col items-center py-3">
          <button
            type="button"
            onClick={listening ? stopListening : startListening}
            disabled={!speechSupported}
            className={`relative flex h-20 w-20 items-center justify-center rounded-full transition-all shadow-lg ${
              listening
                ? "bg-rose-600 text-white animate-pulse scale-105"
                : "bg-amber-600 text-white hover:bg-amber-700"
            } disabled:opacity-40`}
          >
            {listening ? <MicOff className="h-8 w-8" /> : <Mic className="h-8 w-8" />}
          </button>
          <p className="mt-2.5 text-xs font-medium text-stone-600">
            {!speechSupported
              ? t.micUnsupported
              : listening
                ? t.listening
                : t.tapToSpeak}
          </p>
        </div>

        {/* Transcript Textarea */}
        <div className="mt-2">
          <textarea
            rows={3}
            value={transcript}
            onChange={(e) => {
              setTranscript(e.target.value);
              setParsedItems([]);
            }}
            placeholder={t.placeholder}
            className="w-full rounded-2xl border border-stone-200 bg-stone-50 p-3 text-sm text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none"
          />
          <button
            type="button"
            onClick={() => {
              setTranscript(samplePhrase);
              handleParse(samplePhrase);
            }}
            className="mt-1.5 text-left text-xs text-amber-700 hover:underline"
          >
            ✨ {language === "hi" ? "उदाहरण आज़माएँ:" : "Try sample:"} &ldquo;{samplePhrase}&rdquo;
          </button>
        </div>

        {error && (
          <p className="mt-2 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </p>
        )}

        {/* Parse Action */}
        <button
          type="button"
          onClick={() => handleParse()}
          disabled={parsing || !transcript.trim()}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-stone-900 py-3 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-40"
        >
          {parsing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {t.processing}
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              {t.parseButton}
            </>
          )}
        </button>

        {/* Preview Parsed Entries */}
        {parsedItems.length > 0 && (
          <div className="mt-4 space-y-2 border-t border-stone-100 pt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
              {language === "hi" ? "AI द्वारा निकाली गई एंट्री" : "Extracted Entries"}
            </p>
            {parsedItems.map((item, idx) => {
              const partnerCut =
                item.type === "income"
                  ? Math.round((item.amount * partnerSharePercent) / 100)
                  : 0;
              return (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-2xl border border-stone-200 bg-stone-50 p-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          item.type === "income"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {item.type}
                      </span>
                      <span className="text-xs font-medium text-stone-700">
                        {item.category}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-stone-500">{item.note}</p>
                    {partnerCut > 0 && (
                      <p className="mt-1 text-[11px] font-medium text-amber-700">
                        + ₹{partnerCut.toLocaleString("en-IN")} ({partnerSharePercent}% God&apos;s Partner Share)
                      </p>
                    )}
                  </div>
                  <span
                    className={`text-base font-bold ${
                      item.type === "income" ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {item.type === "income" ? "+" : "-"}₹{item.amount.toLocaleString("en-IN")}
                  </span>
                </div>
              );
            })}

            <button
              type="button"
              onClick={handleConfirmSave}
              disabled={saving}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              {language === "hi" ? "सभी एंट्री सेव करें" : "Confirm & Save All"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
