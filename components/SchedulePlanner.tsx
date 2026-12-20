"use client";

import { useState } from "react";
import {
  AlarmClock,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Loader2,
  Mic,
  MicOff,
  Plus,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { Language, ScheduledReminder } from "@/lib/types";
import { useContinuousSpeech } from "@/lib/useContinuousSpeech";

interface ParsedScheduleItem {
  title: string;
  targetTime: string;
  offsetsMinutes: number[];
}

const AVAILABLE_OFFSETS = [
  { value: 30, labelHi: "30m पहले", labelEn: "30m before" },
  { value: 15, labelHi: "15m पहले", labelEn: "15m before" },
  { value: 10, labelHi: "10m पहले", labelEn: "10m before" },
  { value: 5, labelHi: "5m पहले", labelEn: "5m before" },
  { value: 2, labelHi: "2m पहले", labelEn: "2m before" },
  { value: 0, labelHi: "ठीक समय", labelEn: "On time" },
];

interface SchedulePlannerProps {
  reminders: ScheduledReminder[];
  selectedDate: string;
  language: Language;
  onSave: (
    item: Omit<ScheduledReminder, "id" | "createdAt"> & { id?: string }
  ) => Promise<void>;
  onSaveMany: (
    items: (Omit<ScheduledReminder, "id" | "createdAt"> & { id?: string })[]
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function SchedulePlanner({
  reminders,
  selectedDate,
  language,
  onSave,
  onSaveMany,
  onDelete,
}: SchedulePlannerProps) {
  const [mode, setMode] = useState<"voice" | "manual">("voice");
  const [speechLang, setSpeechLang] = useState<"hi-IN" | "en-IN">(
    language === "hi" ? "hi-IN" : "en-IN"
  );
  const [showAlarmOptions, setShowAlarmOptions] = useState(false);
  const [repeatScope, setRepeatScope] = useState<"daily" | "date">("daily");
  const [selectedOffsets, setSelectedOffsets] = useState<number[]>([
    30, 15, 5, 2, 0,
  ]);

  const [title, setTitle] = useState("");
  const [targetTime, setTargetTime] = useState("03:30");
  const [saving, setSaving] = useState(false);

  const [voiceText, setVoiceText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [parsedList, setParsedList] = useState<ParsedScheduleItem[]>([]);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const {
    listening,
    supported: speechSupported,
    start: startSpeech,
    stop: stopSpeech,
  } = useContinuousSpeech({
    lang: speechLang,
    onTranscriptChange: (text) => {
      setVoiceText(text);
      setParsedList([]);
    },
    onError: (errCode) => {
      setVoiceError(
        language === "hi" ? `माइक त्रुटि: ${errCode}` : `Mic error: ${errCode}`
      );
    },
  });

  const toggleOffset = (val: number) => {
    setSelectedOffsets((prev) =>
      prev.includes(val) ? prev.filter((v) => v !== val) : [...prev, val]
    );
  };

  const handleManualAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !targetTime) return;
    const offsets = selectedOffsets.length > 0 ? selectedOffsets : [5, 0];
    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        targetTime,
        offsetsMinutes: offsets,
        scheduleDate: repeatScope === "date" ? selectedDate : null,
        completedDates: [],
        enabled: true,
      });
      setTitle("");
    } finally {
      setSaving(false);
    }
  };

  const startVoice = () => {
    setVoiceError(null);
    if (!speechSupported) {
      setVoiceError(
        language === "hi"
          ? "इस ब्राउज़र में Voice उपलब्ध नहीं है — नीचे टाइप करके शेड्यूल बनाएँ।"
          : "Voice is unavailable here — switch to Type Entry."
      );
      return;
    }
    startSpeech(voiceText);
  };

  const handleParseSchedule = async (overrideText?: string) => {
    stopSpeech();
    const textToParse = (overrideText ?? voiceText).trim();
    if (!textToParse) return;
    setParsing(true);
    setVoiceError(null);

    try {
      const offsets =
        selectedOffsets.length > 0 ? selectedOffsets : [30, 15, 5, 2, 0];
      const res = await fetch("/api/parse-schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: textToParse, defaultOffsets: offsets }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create schedule");

      if (!data.items || data.items.length === 0) {
        setVoiceError(
          language === "hi"
            ? "कोई समय नहीं मिला। कृपया समय के साथ बोलें (जैसे: सुबह 3:30 बजे उठना, 7:00 बजे खाना)।"
            : "No times detected. Include times like '3:30 AM wake up, 7:00 AM breakfast'."
        );
      } else {
        setParsedList(data.items);
      }
    } catch (err) {
      setVoiceError(
        err instanceof Error ? err.message : "Failed to create schedule"
      );
    } finally {
      setParsing(false);
    }
  };

  const handleConfirmAll = async () => {
    if (parsedList.length === 0) return;
    setSaving(true);
    try {
      await onSaveMany(
        parsedList.map((item) => ({
          title: item.title,
          targetTime: item.targetTime,
          offsetsMinutes:
            selectedOffsets.length > 0 ? selectedOffsets : item.offsetsMinutes,
          scheduleDate: repeatScope === "date" ? selectedDate : null,
          completedDates: [],
          enabled: true,
        }))
      );
      setVoiceText("");
      setParsedList([]);
    } finally {
      setSaving(false);
    }
  };

  const sampleSchedule =
    language === "hi"
      ? "सुबह 3:30 बजे उठना है, 4:00 बजे ध्यान और योग, 7:00 बजे नाश्ता, दोपहर 2:00 बजे मीटिंग और रात 9:30 बजे हिसाब लिखना"
      : "3:30 AM wake up, 4:00 AM meditation, 7:00 AM breakfast, 2:00 PM meeting, 9:30 PM daily review";

  const visibleReminders = reminders.filter(
    (rem) => !rem.scheduleDate || rem.scheduleDate === selectedDate
  );

  const offsetSummary =
    selectedOffsets.length > 0
      ? [...selectedOffsets]
          .sort((a, b) => b - a)
          .map((v) => (v === 0 ? (language === "hi" ? "ठीक समय" : "On time") : `${v}m`))
          .join(", ")
      : language === "hi"
        ? "कोई अलार्म नहीं"
        : "No alerts";

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs space-y-4">
        {/* Header */}
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 shrink-0">
            <AlarmClock className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-stone-900">
              {language === "hi" ? "आज का शेड्यूल जोड़ें" : "Add Daily Schedule"}
            </h2>
            <p className="text-[11px] text-stone-500">
              {language === "hi"
                ? "पूरा दिन एक साथ बोलें या एक-एक काम टाइप करें"
                : "Speak your whole day at once or type tasks one by one"}
            </p>
          </div>
        </div>

        {/* Voice / Manual Mode Switcher */}
        <div className="flex rounded-xl bg-stone-100 p-1">
          <button
            type="button"
            onClick={() => setMode("voice")}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              mode === "voice"
                ? "bg-white text-amber-700 shadow-2xs"
                : "text-stone-600"
            }`}
          >
            <Mic className="h-3.5 w-3.5" />
            {language === "hi" ? "बोलकर बनाएँ" : "Speak Schedule"}
          </button>
          <button
            type="button"
            onClick={() => setMode("manual")}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              mode === "manual"
                ? "bg-white text-stone-900 shadow-2xs"
                : "text-stone-600"
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            {language === "hi" ? "टाइप करके जोड़ें" : "Type Entry"}
          </button>
        </div>

        {/* STEP 1: VOICE MODE (Completely separated from alarm timing chips) */}
        {mode === "voice" && (
          <div className="rounded-2xl border border-amber-200/70 bg-amber-50/40 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={listening ? stopSpeech : startVoice}
                className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition ${
                  listening
                    ? "bg-rose-600 animate-pulse"
                    : "bg-amber-600 hover:bg-amber-700"
                }`}
              >
                {listening ? (
                  <>
                    <MicOff className="h-4 w-4" />
                    {language === "hi" ? "सुन रहा हूँ... रोकें" : "Listening... Stop"}
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" />
                    {language === "hi" ? "माइक दबाकर बोलें" : "Tap Mic & Speak"}
                  </>
                )}
              </button>

              <div className="flex rounded-lg bg-white border border-stone-200 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setSpeechLang("hi-IN")}
                  className={`rounded-md px-2 py-1 font-medium ${
                    speechLang === "hi-IN"
                      ? "bg-amber-100 text-amber-900"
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
                      ? "bg-amber-100 text-amber-900"
                      : "text-stone-500"
                  }`}
                >
                  EN
                </button>
              </div>
            </div>

            <textarea
              rows={3}
              value={voiceText}
              onChange={(e) => {
                setVoiceText(e.target.value);
                setParsedList([]);
              }}
              placeholder={
                language === "hi"
                  ? "बोलें: सुबह 3:30 बजे उठना है, 7:00 बजे नाश्ता, दोपहर 2:00 बजे मीटिंग..."
                  : "Speak: 3:30 AM wake up, 7:00 AM breakfast, 2:00 PM meeting..."
              }
              className="w-full rounded-2xl border border-stone-200 bg-white p-3 text-sm text-stone-900 focus:border-amber-500 focus:outline-none"
            />

            <button
              type="button"
              onClick={() => {
                setVoiceText(sampleSchedule);
                handleParseSchedule(sampleSchedule);
              }}
              className="block text-left text-[11px] text-amber-800 hover:underline"
            >
              💡 {language === "hi" ? "उदाहरण देखें:" : "Try sample:"} &ldquo;
              {sampleSchedule}&rdquo;
            </button>

            {voiceError && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {voiceError}
              </p>
            )}

            <button
              type="button"
              onClick={() => handleParseSchedule()}
              disabled={parsing || !voiceText.trim()}
              className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-stone-900 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-40"
            >
              {parsing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {language === "hi" ? "शेड्यूल तैयार हो रहा है..." : "Creating schedule..."}
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  {language === "hi" ? "शेड्यूल बनाएँ" : "Create Schedule"}
                </>
              )}
            </button>

            {parsedList.length > 0 && (
              <div className="space-y-2 border-t border-amber-200/60 pt-3">
                <p className="text-[11px] font-semibold text-stone-600">
                  {language === "hi"
                    ? `तैयार शेड्यूल (${parsedList.length} काम) — जाँचकर सेव करें:`
                    : `Review Schedule (${parsedList.length} items):`}
                </p>
                {parsedList.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white px-3 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
                        {item.targetTime}
                      </span>
                      <span className="text-xs font-semibold text-stone-800">
                        {item.title}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setParsedList((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="p-1 text-stone-400 hover:text-rose-600"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={handleConfirmAll}
                  disabled={saving}
                  className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Check className="h-4 w-4" />
                  {language === "hi" ? "पूरा शेड्यूल सेव करें" : "Save Schedule"}
                </button>
              </div>
            )}
          </div>
        )}

        {/* MANUAL MODE */}
        {mode === "manual" && (
          <form onSubmit={handleManualAdd} className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  language === "hi"
                    ? "काम का नाम (जैसे: सुबह उठना, खाना)"
                    : "Task name (e.g. Wake up, Lunch)"
                }
                className="flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none"
              />
              <input
                type="time"
                required
                value={targetTime}
                onChange={(e) => setTargetTime(e.target.value)}
                className="rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-2 text-sm font-semibold text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={saving || !title.trim()}
              className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-stone-900 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
              {language === "hi" ? "शेड्यूल में जोड़ें" : "Add to Schedule"}
            </button>
          </form>
        )}

        {/* STEP 2: SEPARATE COLLAPSIBLE ALARM & REPEAT SETTINGS */}
        <div className="rounded-2xl border border-stone-200 bg-stone-50/80 p-3">
          <button
            type="button"
            onClick={() => setShowAlarmOptions((v) => !v)}
            className="flex w-full items-center justify-between gap-2 text-left"
          >
            <div className="flex items-center gap-2 min-w-0">
              <SlidersHorizontal className="h-4 w-4 text-amber-600 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-stone-800">
                  {language === "hi"
                    ? "अलार्म व दोहराव सेटिंग्स"
                    : "Alarm & Repeat Options"}
                </p>
                <p className="truncate text-[10px] text-stone-500">
                  {repeatScope === "daily"
                    ? language === "hi"
                      ? "रोज़ाना"
                      : "Daily"
                    : selectedDate}{" "}
                  • {offsetSummary}
                </p>
              </div>
            </div>
            {showAlarmOptions ? (
              <ChevronUp className="h-4 w-4 text-stone-500 shrink-0" />
            ) : (
              <ChevronDown className="h-4 w-4 text-stone-500 shrink-0" />
            )}
          </button>

          {showAlarmOptions && (
            <div className="mt-3 space-y-3 border-t border-stone-200/80 pt-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRepeatScope("daily")}
                  className={`flex-1 rounded-xl py-1.5 text-[11px] font-semibold border transition ${
                    repeatScope === "daily"
                      ? "border-amber-500 bg-white text-amber-900"
                      : "border-stone-200 bg-stone-100 text-stone-600"
                  }`}
                >
                  {language === "hi" ? "🔁 रोज़ाना" : "🔁 Daily"}
                </button>
                <button
                  type="button"
                  onClick={() => setRepeatScope("date")}
                  className={`flex-1 flex items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold border transition ${
                    repeatScope === "date"
                      ? "border-amber-500 bg-white text-amber-900"
                      : "border-stone-200 bg-stone-100 text-stone-600"
                  }`}
                >
                  <Calendar className="h-3 w-3" />
                  {language === "hi" ? `सिर्फ ${selectedDate}` : `Only ${selectedDate}`}
                </button>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-medium text-stone-600">
                  {language === "hi"
                    ? "काम से कितनी देर पहले अलार्म बजे:"
                    : "Remind me before task:"}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {AVAILABLE_OFFSETS.map((opt) => {
                    const active = selectedOffsets.includes(opt.value);
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => toggleOffset(opt.value)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                          active
                            ? "bg-amber-600 text-white shadow-2xs"
                            : "border border-stone-200 bg-white text-stone-600 hover:bg-stone-100"
                        }`}
                      >
                        {language === "hi" ? opt.labelHi : opt.labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Scheduled Items List for Selected Date */}
      <div className="space-y-2.5">
        <h3 className="px-1 text-xs font-semibold uppercase tracking-wide text-stone-500">
          {language === "hi"
            ? `आपका शेड्यूल (${visibleReminders.length})`
            : `Your Schedule (${visibleReminders.length})`}
        </h3>

        {visibleReminders.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-stone-200 bg-white/60 p-5 text-center text-xs text-stone-400">
            {language === "hi"
              ? "इस तारीख के लिए कोई शेड्यूल नहीं है। ऊपर बोलकर या टाइप करके जोड़ें।"
              : "No schedule for this date. Speak or type your routine above."}
          </div>
        ) : (
          visibleReminders.map((rem) => {
            const isDoneForDate = Boolean(
              rem.completedDates?.includes(selectedDate)
            );

            const toggleCompleteForDate = () => {
              const current = rem.completedDates || [];
              const nextDates = isDoneForDate
                ? current.filter((d) => d !== selectedDate)
                : [...current, selectedDate];
              onSave({
                id: rem.id,
                title: rem.title,
                targetTime: rem.targetTime,
                offsetsMinutes: rem.offsetsMinutes,
                scheduleDate: rem.scheduleDate ?? null,
                completedDates: nextDates,
                enabled: rem.enabled,
              });
            };

            return (
              <div
                key={rem.id}
                className={`rounded-3xl border p-3.5 transition ${
                  isDoneForDate
                    ? "border-emerald-200 bg-emerald-50/70"
                    : rem.enabled
                      ? "border-stone-200/80 bg-white shadow-2xs"
                      : "border-stone-200/50 bg-stone-50 opacity-70"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={toggleCompleteForDate}
                      className="shrink-0"
                      aria-label="Mark scheduled task complete"
                    >
                      {isDoneForDate ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      ) : (
                        <Circle className="h-5 w-5 text-stone-300" />
                      )}
                    </button>
                    <span className="rounded-xl bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900 shrink-0">
                      {rem.targetTime}
                    </span>
                    <span
                      className={`truncate text-sm font-semibold ${
                        isDoneForDate
                          ? "line-through text-stone-400"
                          : "text-stone-900"
                      }`}
                    >
                      {rem.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onSave({
                          id: rem.id,
                          title: rem.title,
                          targetTime: rem.targetTime,
                          offsetsMinutes: rem.offsetsMinutes,
                          scheduleDate: rem.scheduleDate ?? null,
                          completedDates: rem.completedDates ?? [],
                          enabled: !rem.enabled,
                        })
                      }
                      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                        rem.enabled
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-stone-200 text-stone-600"
                      }`}
                    >
                      {rem.enabled
                        ? language === "hi"
                          ? "चालू"
                          : "ON"
                        : language === "hi"
                          ? "बंद"
                          : "OFF"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(rem.id)}
                      className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-rose-600"
                      aria-label="Delete schedule"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-7">
                  <Bell className="h-3 w-3 text-amber-600" />
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                    {rem.scheduleDate
                      ? rem.scheduleDate
                      : language === "hi"
                        ? "रोज़ाना"
                        : "Daily"}
                  </span>
                  {rem.offsetsMinutes.map((off) => (
                    <span
                      key={off}
                      className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-700"
                    >
                      {off === 0
                        ? language === "hi"
                          ? "ठीक समय"
                          : "On time"
                        : `${off}m`}
                    </span>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
