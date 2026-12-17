"use client";

import { CheckCircle2, Circle, Heart, Minus, Plus, ShieldCheck, Sparkles, Sun, Moon } from "lucide-react";
import { COPY } from "@/lib/i18n";
import { calculateDisciplineScore, DailyDiscipline, Language } from "@/lib/types";

interface DisciplineChecklistProps {
  discipline: DailyDiscipline;
  language: Language;
  onChange: (next: DailyDiscipline) => void;
}

export function DisciplineChecklist({
  discipline,
  language,
  onChange,
}: DisciplineChecklistProps) {
  const t = COPY[language].checklist;
  const score = calculateDisciplineScore(discipline);

  const toggleTask = (id: string) => {
    onChange({
      ...discipline,
      priorityTasks: discipline.priorityTasks.map((task) =>
        task.id === id ? { ...task, done: !task.done } : task
      ),
    });
  };

  const updateTaskText = (id: string, text: string) => {
    onChange({
      ...discipline,
      priorityTasks: discipline.priorityTasks.map((task) =>
        task.id === id ? { ...task, text } : task
      ),
    });
  };

  return (
    <div className="space-y-4">
      {/* Header & Score Bar */}
      <div className="rounded-3xl bg-white p-4 shadow-xs border border-stone-200/80">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-base font-semibold text-stone-900">{t.title}</h2>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
            {score}%
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-300"
            style={{ width: `${score}%` }}
          />
        </div>
      </div>

      {/* Morning Planning */}
      <button
        type="button"
        onClick={() =>
          onChange({ ...discipline, morningPlanning: !discipline.morningPlanning })
        }
        className={`flex w-full items-start gap-3 rounded-3xl border p-4 text-left transition ${
          discipline.morningPlanning
            ? "border-emerald-200 bg-emerald-50/70"
            : "border-stone-200/80 bg-white"
        }`}
      >
        <div className="mt-0.5 text-amber-600">
          {discipline.morningPlanning ? (
            <CheckCircle2 className="h-6 w-6 text-emerald-600" />
          ) : (
            <Circle className="h-6 w-6 text-stone-300" />
          )}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-1.5">
            <Sun className="h-4 w-4 text-amber-500" />
            <span className="text-sm font-semibold text-stone-900">
              {t.morningPlanning}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-stone-500">{t.morningDesc}</p>
        </div>
      </button>

      {/* Top 3 Priority Tasks */}
      <div className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-xs">
        <h3 className="mb-3 text-sm font-semibold text-stone-900">{t.top3Title}</h3>
        <div className="space-y-2.5">
          {discipline.priorityTasks.map((task, idx) => (
            <div key={task.id} className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => toggleTask(task.id)}
                className="shrink-0"
                aria-label={`Toggle task ${idx + 1}`}
              >
                {task.done ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                ) : (
                  <Circle className="h-5 w-5 text-stone-300" />
                )}
              </button>
              <input
                type="text"
                value={task.text}
                onChange={(e) => updateTaskText(task.id, e.target.value)}
                placeholder={`${idx + 1}. ${t.taskPlaceholder}`}
                className={`w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm focus:border-amber-500 focus:bg-white focus:outline-none ${
                  task.done ? "line-through text-stone-400" : "text-stone-800"
                }`}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Giving & Appreciation Log (0..5) */}
      <div className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-xs">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5">
              <Heart className="h-4 w-4 text-rose-500" />
              <h3 className="text-sm font-semibold text-stone-900">
                {t.appreciationTitle}
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-stone-500">{t.appreciationDesc}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...discipline,
                  appreciationCount: Math.max(0, discipline.appreciationCount - 1),
                })
              }
              className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-8 text-center text-base font-bold text-stone-900">
              {discipline.appreciationCount}/5
            </span>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...discipline,
                  appreciationCount: Math.min(5, discipline.appreciationCount + 1),
                })
              }
              className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-600 text-white hover:bg-amber-700"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="mt-3 flex gap-1.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              className={`h-2 flex-1 rounded-full transition ${
                n <= discipline.appreciationCount ? "bg-rose-500" : "bg-stone-100"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Zero Gossip Streak */}
      <button
        type="button"
        onClick={() =>
          onChange({ ...discipline, zeroGossip: !discipline.zeroGossip })
        }
        className={`flex w-full items-start gap-3 rounded-3xl border p-4 text-left transition ${
          discipline.zeroGossip
            ? "border-emerald-200 bg-emerald-50/70"
            : "border-stone-200/80 bg-white"
        }`}
      >
        <div className="mt-0.5">
          {discipline.zeroGossip ? (
            <CheckCircle2 className="h-6 w-6 text-emerald-600" />
          ) : (
            <Circle className="h-6 w-6 text-stone-300" />
          )}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span className="text-sm font-semibold text-stone-900">
              {t.zeroGossip}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-stone-500">{t.zeroGossipDesc}</p>
        </div>
      </button>

      {/* 1% Self Upgrade */}
      <div className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-1.5 mb-2">
          <Sparkles className="h-4 w-4 text-amber-500" />
          <h3 className="text-sm font-semibold text-stone-900">{t.selfUpgrade}</h3>
        </div>
        <textarea
          rows={2}
          value={discipline.selfUpgradeNote}
          onChange={(e) =>
            onChange({ ...discipline, selfUpgradeNote: e.target.value })
          }
          placeholder={t.selfUpgradePlaceholder}
          className="w-full rounded-2xl border border-stone-200 bg-stone-50 p-3 text-sm text-stone-800 focus:border-amber-500 focus:bg-white focus:outline-none"
        />
      </div>

      {/* Night Review */}
      <button
        type="button"
        onClick={() =>
          onChange({ ...discipline, nightReview: !discipline.nightReview })
        }
        className={`flex w-full items-start gap-3 rounded-3xl border p-4 text-left transition ${
          discipline.nightReview
            ? "border-emerald-200 bg-emerald-50/70"
            : "border-stone-200/80 bg-white"
        }`}
      >
        <div className="mt-0.5">
          {discipline.nightReview ? (
            <CheckCircle2 className="h-6 w-6 text-emerald-600" />
          ) : (
            <Circle className="h-6 w-6 text-stone-300" />
          )}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-1.5">
            <Moon className="h-4 w-4 text-indigo-500" />
            <span className="text-sm font-semibold text-stone-900">
              {t.nightReview}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-stone-500">{t.nightReviewDesc}</p>
        </div>
      </button>
    </div>
  );
}
