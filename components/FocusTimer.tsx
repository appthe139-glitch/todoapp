"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, Timer } from "lucide-react";
import { playLoudChime, speakReminder } from "@/lib/alertSound";
import { Language } from "@/lib/types";

const PRESETS = [5, 15, 30];

export function FocusTimer({ language }: { language: Language }) {
  const [minutes, setMinutes] = useState(30);
  const [secondsLeft, setSecondsLeft] = useState(30 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playLoudChime();
          speakReminder(
            language === "hi"
              ? "आपका ध्यान और प्लानिंग टाइमर पूरा हो गया है।"
              : "Your focus and planning timer is complete.",
            language
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(id);
  }, [running, language]);

  const selectPreset = (m: number) => {
    setRunning(false);
    setMinutes(m);
    setSecondsLeft(m * 60);
  };

  const totalSeconds = minutes * 60;
  const progress =
    totalSeconds > 0
      ? Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100)
      : 0;
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Timer className="h-4 w-4 text-amber-600" />
          <h3 className="text-sm font-semibold text-stone-900">
            {language === "hi"
              ? "ध्यान और प्लानिंग टाइमर"
              : "Focus & Planning Timer"}
          </h3>
        </div>
        <div className="flex gap-1">
          {PRESETS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => selectPreset(m)}
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
                minutes === m
                  ? "bg-amber-600 text-white"
                  : "bg-stone-100 text-stone-600 hover:bg-stone-200"
              }`}
            >
              {m}m
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="text-3xl font-bold tabular-nums tracking-tight text-stone-900">
          {mm}:{ss}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className={`flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-semibold text-white transition ${
              running
                ? "bg-stone-800 hover:bg-stone-900"
                : "bg-amber-600 hover:bg-amber-700"
            }`}
          >
            {running ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                {language === "hi" ? "रोकें" : "Pause"}
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                {language === "hi" ? "शुरू करें" : "Start"}
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => selectPreset(minutes)}
            className="rounded-2xl border border-stone-200 bg-stone-50 p-2 text-stone-600 hover:bg-stone-100"
            aria-label="Reset timer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-stone-100">
        <div
          className="h-full rounded-full bg-amber-500 transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
