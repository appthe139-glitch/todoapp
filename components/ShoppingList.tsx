"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Circle,
  Loader2,
  Mic,
  MicOff,
  Plus,
  Share2,
  ShoppingBag,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Language, ShoppingItem } from "@/lib/types";
import { useContinuousSpeech } from "@/lib/useContinuousSpeech";

interface ShoppingListProps {
  items: ShoppingItem[];
  language: Language;
  onAddItems: (names: string[]) => Promise<void>;
  onToggleItem: (id: string) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
  onClearBought: () => Promise<void>;
}

export function ShoppingList({
  items,
  language,
  onAddItems,
  onToggleItem,
  onDeleteItem,
  onClearBought,
}: ShoppingListProps) {
  const [speechLang, setSpeechLang] = useState<"hi-IN" | "en-IN">(
    language === "hi" ? "hi-IN" : "en-IN"
  );
  const [voiceText, setVoiceText] = useState("");
  const [manualInput, setManualInput] = useState("");
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    listening,
    supported: speechSupported,
    start: startSpeech,
    stop: stopSpeech,
  } = useContinuousSpeech({
    lang: speechLang,
    onTranscriptChange: setVoiceText,
    onError: (errCode) => {
      setError(
        language === "hi" ? `माइक त्रुटि: ${errCode}` : `Mic error: ${errCode}`
      );
    },
  });

  const handleVoiceAdd = async () => {
    stopSpeech();
    const text = voiceText.trim();
    if (!text) return;

    setParsing(true);
    setError(null);
    try {
      const res = await fetch("/api/parse-shopping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to parse items");

      const parsed: string[] = Array.isArray(data.items) ? data.items : [];
      if (parsed.length === 0) {
        setError(
          language === "hi"
            ? "कोई सामान समझ नहीं आया, कृपया दोबारा बोलें।"
            : "Could not detect items, please try again."
        );
        return;
      }

      await onAddItems(parsed);
      setVoiceText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add items");
    } finally {
      setParsing(false);
    }
  };

  const handleManualAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = manualInput.trim();
    if (!text) return;
    await onAddItems([text]);
    setManualInput("");
  };

  const pendingItems = items.filter((i) => !i.bought);
  const boughtItems = items.filter((i) => i.bought);

  const handleShareList = async () => {
    const lines = pendingItems.map((i, idx) => `${idx + 1}. ${i.name}`).join("\n");
    const shareText =
      pendingItems.length > 0
        ? `${language === "hi" ? "🛒 घर का सामान (लाना बाकी):" : "🛒 Shopping List:"}\n${lines}`
        : language === "hi"
          ? "🛒 सामान की लिस्ट अभी खाली है।"
          : "🛒 Shopping list is empty.";

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: language === "hi" ? "सामान की लिस्ट" : "Shopping List",
          text: shareText,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
      }
    }
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(shareText);
      } catch {
        // Ignore clipboard errors when document is unfocused
      }
    }
  };

  return (
    <div className="space-y-4">
      {/* Voice Shopping Input Card */}
      <div className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-amber-600" />
            <div>
              <h2 className="text-sm font-semibold text-stone-900">
                {language === "hi"
                  ? "घर का सामान / बाज़ार लिस्ट"
                  : "Home & Market Shopping List"}
              </h2>
              <p className="text-[11px] text-stone-500">
                {language === "hi"
                  ? "जो सामान खत्म हो जाए, बोलकर तुरंत नोट कर लें"
                  : "Speak what ran out at home so you never forget at the market"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleShareList}
            className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 shrink-0"
          >
            <Share2 className="h-3 w-3" />
            {language === "hi" ? "शेयर" : "Share"}
          </button>
        </div>

        {/* Voice Controls */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={!speechSupported}
            onClick={() => {
              setError(null);
              if (listening) stopSpeech();
              else startSpeech(voiceText);
            }}
            className={`flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-semibold text-white shadow-sm transition ${
              listening
                ? "bg-rose-600 animate-pulse"
                : "bg-amber-600 hover:bg-amber-700"
            } disabled:opacity-40`}
          >
            {listening ? (
              <>
                <MicOff className="h-4 w-4" />
                {language === "hi" ? "रोकें" : "Stop"}
              </>
            ) : (
              <>
                <Mic className="h-4 w-4" />
                {language === "hi" ? "बोलकर जोड़ें" : "Speak Items"}
              </>
            )}
          </button>

          <div className="flex rounded-lg bg-stone-100 p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setSpeechLang("hi-IN")}
              className={`rounded-md px-2 py-1 font-medium ${
                speechLang === "hi-IN"
                  ? "bg-white text-stone-900 shadow-2xs"
                  : "text-stone-500"
              }`}
            >
              हिन्दी
            </button>
            <button
              type="button"
              onClick={() => setSpeechLang("en-IN")}
              className={`rounded-md px-2 py-1 font-medium ${
                speechLang === "en-IN"
                  ? "bg-white text-stone-900 shadow-2xs"
                  : "text-stone-500"
              }`}
            >
              EN
            </button>
          </div>
        </div>

        <textarea
          rows={2}
          value={voiceText}
          onChange={(e) => setVoiceText(e.target.value)}
          placeholder={
            language === "hi"
              ? "बोलें: दूध, 2 किलो चीनी, टमाटर और हल्दी खत्म हो गई है..."
              : "Speak: Milk, 2kg sugar, tomatoes and turmeric..."
          }
          className="w-full rounded-2xl border border-stone-200 bg-stone-50 p-3 text-sm text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none"
        />

        {error && (
          <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={handleVoiceAdd}
          disabled={parsing || !voiceText.trim()}
          className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-stone-900 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-40"
        >
          {parsing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          {language === "hi" ? "लिस्ट में जोड़ें" : "Add Spoken Items"}
        </button>

        {/* Manual Quick Add */}
        <form onSubmit={handleManualAdd} className="flex gap-2 pt-1 border-t border-stone-100">
          <input
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder={
              language === "hi" ? "या एक सामान टाइप करें..." : "Or type one item..."
            }
            className="flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm focus:border-amber-500 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={!manualInput.trim()}
            className="inline-flex items-center gap-1 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            {language === "hi" ? "जोड़ें" : "Add"}
          </button>
        </form>
      </div>

      {/* Pending To-Buy Items */}
      <div className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-stone-900">
            {language === "hi"
              ? `खरीदना बाकी (${pendingItems.length})`
              : `To Buy (${pendingItems.length})`}
          </h3>
        </div>

        {pendingItems.length === 0 ? (
          <p className="py-4 text-center text-xs text-stone-400">
            {language === "hi"
              ? "अभी कोई सामान बाकी नहीं है।"
              : "No items left to buy."}
          </p>
        ) : (
          pendingItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between rounded-2xl bg-stone-50 px-3 py-2.5"
            >
              <button
                type="button"
                onClick={() => onToggleItem(item.id)}
                className="flex items-center gap-2.5 text-left flex-1 min-w-0"
              >
                <Circle className="h-5 w-5 text-amber-600 shrink-0" />
                <span className="text-sm font-medium text-stone-900 truncate">
                  {item.name}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onDeleteItem(item.id)}
                className="rounded-lg p-1 text-stone-400 hover:bg-stone-200 hover:text-rose-600"
                aria-label="Delete item"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Bought Items */}
      {boughtItems.length > 0 && (
        <div className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-stone-600">
              {language === "hi"
                ? `खरीदा गया (${boughtItems.length})`
                : `Bought (${boughtItems.length})`}
            </h3>
            <button
              type="button"
              onClick={onClearBought}
              className="text-xs font-semibold text-rose-600 hover:underline"
            >
              {language === "hi" ? "साफ़ करें" : "Clear Bought"}
            </button>
          </div>

          {boughtItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between rounded-2xl bg-emerald-50/60 px-3 py-2"
            >
              <button
                type="button"
                onClick={() => onToggleItem(item.id)}
                className="flex items-center gap-2.5 text-left flex-1 min-w-0"
              >
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                <span className="text-sm text-stone-400 line-through truncate">
                  {item.name}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onDeleteItem(item.id)}
                className="rounded-lg p-1 text-stone-400 hover:text-rose-600"
                aria-label="Delete bought item"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
