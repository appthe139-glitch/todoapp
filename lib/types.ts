export type Language = "hi" | "en";

export type TransactionType = "income" | "expense" | "seva";

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  note: string;
  partnerShareAmount: number;
  createdAt: string;
}

export interface PriorityTask {
  id: string;
  text: string;
  done: boolean;
}

export interface DailyDiscipline {
  date: string; // YYYY-MM-DD
  morningPlanning: boolean;
  priorityTasks: PriorityTask[];
  appreciationCount: number; // 0..5
  zeroGossip: boolean;
  selfUpgradeNote: string;
  nightReview: boolean;
}

export interface AppSettings {
  partnerSharePercent: number;
  morningTime: string;
  afternoonTime: string;
  nightTime: string;
  timezone: string;
  notificationsEnabled: boolean;
  language: Language;
}

export interface ParsedVoiceItem {
  type: TransactionType;
  amount: number;
  category: string;
  note: string;
}

export interface ScheduledReminder {
  id: string;
  title: string;
  targetTime: string; // "HH:MM" 24-hour format
  offsetsMinutes: number[]; // e.g. [30, 15, 10, 5, 2, 0]
  scheduleDate?: string | null; // null = daily recurring, "YYYY-MM-DD" = specific date
  completedDates?: string[]; // ["YYYY-MM-DD", ...]
  enabled: boolean;
  createdAt: string;
}

export interface ShoppingItem {
  id: string;
  name: string;
  bought: boolean;
  createdAt: string;
}

export const DEFAULT_SETTINGS: AppSettings = {
  partnerSharePercent: 10,
  morningTime: "07:00",
  afternoonTime: "14:00",
  nightTime: "21:30",
  timezone: "Asia/Kolkata",
  notificationsEnabled: false,
  language: "hi",
};

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function createEmptyDiscipline(date: string = getTodayKey()): DailyDiscipline {
  return {
    date,
    morningPlanning: false,
    priorityTasks: [
      { id: "t1", text: "", done: false },
      { id: "t2", text: "", done: false },
      { id: "t3", text: "", done: false },
    ],
    appreciationCount: 0,
    zeroGossip: false,
    selfUpgradeNote: "",
    nightReview: false,
  };
}

export function calculateDisciplineScore(d: DailyDiscipline): number {
  let points = 0;
  const totalPoints = 6;
  if (d.morningPlanning) points += 1;
  const filledTasks = d.priorityTasks.filter((t) => t.text.trim().length > 0);
  const doneTasks = filledTasks.filter((t) => t.done);
  if (filledTasks.length > 0 && doneTasks.length === filledTasks.length) {
    points += 1;
  } else if (doneTasks.length > 0) {
    points += 0.5;
  }
  if (d.appreciationCount >= 5) {
    points += 1;
  } else if (d.appreciationCount > 0) {
    points += d.appreciationCount / 5;
  }
  if (d.zeroGossip) points += 1;
  if (d.selfUpgradeNote.trim().length > 0) points += 1;
  if (d.nightReview) points += 1;

  return Math.round((points / totalPoints) * 100);
}
