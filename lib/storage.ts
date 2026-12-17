import { getSupabaseBrowserClient } from "./supabase";
import {
  AppSettings,
  calculateDisciplineScore,
  createEmptyDiscipline,
  DailyDiscipline,
  DEFAULT_SETTINGS,
  getTodayKey,
  ScheduledReminder,
  Transaction,
} from "./types";

const KEYS = {
  DEVICE_ID: "ddt_device_id",
  SETTINGS: "ddt_settings",
  TRANSACTIONS: "ddt_transactions",
  DISCIPLINE: "ddt_discipline_map",
  SCHEDULED_REMINDERS: "ddt_scheduled_reminders",
};

let activeAuthUserId: string | null = null;

export function setAuthenticatedUserId(userId: string | null): void {
  activeAuthUserId = userId;
}

export function getDeviceId(): string {
  if (activeAuthUserId) return activeAuthUserId;
  if (typeof window === "undefined") return "server";
  let id = localStorage.getItem(KEYS.DEVICE_ID);
  if (!id) {
    id =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `dev_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    localStorage.setItem(KEYS.DEVICE_ID, id);
  }
  return id;
}

export function loadLocalSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  if (typeof window !== "undefined") {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  }
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;

  const deviceId = getDeviceId();
  await supabase.from("user_settings").upsert(
    {
      device_id: deviceId,
      partner_share_percent: settings.partnerSharePercent,
      morning_time: settings.morningTime,
      afternoon_time: settings.afternoonTime,
      night_time: settings.nightTime,
      timezone: settings.timezone,
      language: settings.language,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "device_id" }
  );
}

export function loadLocalTransactions(): Transaction[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEYS.TRANSACTIONS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function fetchTransactions(): Promise<Transaction[]> {
  const local = loadLocalTransactions();
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return local;

  const deviceId = getDeviceId();
  const { data, error } = await supabase
    .from("transactions")
    .select("*")
    .eq("device_id", deviceId)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error || !data) return local;

  const mapped: Transaction[] = data.map((row) => ({
    id: row.id,
    type: row.type,
    amount: Number(row.amount),
    category: row.category,
    note: row.note,
    partnerShareAmount: Number(row.partner_share_amount || 0),
    createdAt: row.created_at,
  }));

  if (typeof window !== "undefined") {
    localStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(mapped));
  }
  return mapped;
}

export async function addTransactions(
  items: Omit<Transaction, "id" | "createdAt">[]
): Promise<Transaction[]> {
  const now = new Date().toISOString();
  const created: Transaction[] = items.map((item) => ({
    ...item,
    id:
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `tx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: now,
  }));

  const existing = loadLocalTransactions();
  const next = [...created, ...existing];
  if (typeof window !== "undefined") {
    localStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(next));
  }

  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    const deviceId = getDeviceId();
    await supabase.from("transactions").insert(
      created.map((t) => ({
        id: t.id,
        device_id: deviceId,
        type: t.type,
        amount: t.amount,
        category: t.category,
        note: t.note,
        partner_share_amount: t.partnerShareAmount,
        created_at: t.createdAt,
      }))
    );
  }

  return next;
}

export async function deleteTransaction(id: string): Promise<Transaction[]> {
  const existing = loadLocalTransactions();
  const next = existing.filter((t) => t.id !== id);
  if (typeof window !== "undefined") {
    localStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(next));
  }
  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    await supabase.from("transactions").delete().eq("id", id);
  }
  return next;
}

export function loadLocalDisciplineMap(): Record<string, DailyDiscipline> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(KEYS.DISCIPLINE);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function loadTodayDiscipline(): DailyDiscipline {
  const today = getTodayKey();
  const map = loadLocalDisciplineMap();
  return map[today] || createEmptyDiscipline(today);
}

export async function saveTodayDiscipline(
  discipline: DailyDiscipline
): Promise<void> {
  const map = loadLocalDisciplineMap();
  map[discipline.date] = discipline;
  if (typeof window !== "undefined") {
    localStorage.setItem(KEYS.DISCIPLINE, JSON.stringify(map));
  }

  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;

  const deviceId = getDeviceId();
  await supabase.from("daily_discipline").upsert(
    {
      device_id: deviceId,
      entry_date: discipline.date,
      morning_planning: discipline.morningPlanning,
      priority_tasks: discipline.priorityTasks,
      appreciation_count: discipline.appreciationCount,
      zero_gossip: discipline.zeroGossip,
      self_upgrade_note: discipline.selfUpgradeNote,
      night_review: discipline.nightReview,
      completion_score: calculateDisciplineScore(discipline),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "device_id,entry_date" }
  );
}

export function calculateStreak(map: Record<string, DailyDiscipline>): number {
  let streak = 0;
  const cursor = new Date();

  for (let i = 0; i < 365; i++) {
    const y = cursor.getFullYear();
    const m = String(cursor.getMonth() + 1).padStart(2, "0");
    const d = String(cursor.getDate()).padStart(2, "0");
    const key = `${y}-${m}-${d}`;
    const entry = map[key];

    if (entry && calculateDisciplineScore(entry) >= 50) {
      streak += 1;
    } else if (i > 0) {
      break;
    }
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

export function loadLocalScheduledReminders(): ScheduledReminder[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEYS.SCHEDULED_REMINDERS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function fetchScheduledReminders(): Promise<ScheduledReminder[]> {
  const local = loadLocalScheduledReminders();
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return local;

  const deviceId = getDeviceId();
  const { data, error } = await supabase
    .from("scheduled_reminders")
    .select("*")
    .eq("device_id", deviceId)
    .order("target_time", { ascending: true });

  if (error || !data) return local;

  const mapped: ScheduledReminder[] = data.map((row) => ({
    id: row.id,
    title: row.title,
    targetTime: row.target_time,
    offsetsMinutes: Array.isArray(row.offsets_minutes)
      ? row.offsets_minutes.map(Number)
      : [15, 5, 0],
    enabled: Boolean(row.enabled),
    createdAt: row.created_at,
  }));

  if (typeof window !== "undefined") {
    localStorage.setItem(KEYS.SCHEDULED_REMINDERS, JSON.stringify(mapped));
  }
  return mapped;
}

export async function saveScheduledReminder(
  item: Omit<ScheduledReminder, "id" | "createdAt"> & { id?: string }
): Promise<ScheduledReminder[]> {
  const existing = loadLocalScheduledReminders();
  const id =
    item.id ||
    (typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `rem_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);

  const record: ScheduledReminder = {
    id,
    title: item.title,
    targetTime: item.targetTime,
    offsetsMinutes: [...item.offsetsMinutes].sort((a, b) => b - a),
    enabled: item.enabled,
    createdAt: new Date().toISOString(),
  };

  const idx = existing.findIndex((r) => r.id === id);
  const next =
    idx >= 0
      ? existing.map((r) => (r.id === id ? record : r))
      : [...existing, record].sort((a, b) =>
          a.targetTime.localeCompare(b.targetTime)
        );

  if (typeof window !== "undefined") {
    localStorage.setItem(KEYS.SCHEDULED_REMINDERS, JSON.stringify(next));
  }

  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    const deviceId = getDeviceId();
    await supabase.from("scheduled_reminders").upsert(
      {
        id: record.id,
        device_id: deviceId,
        title: record.title,
        target_time: record.targetTime,
        offsets_minutes: record.offsetsMinutes,
        enabled: record.enabled,
      },
      { onConflict: "id" }
    );
  }

  return next;
}

export async function deleteScheduledReminder(
  id: string
): Promise<ScheduledReminder[]> {
  const existing = loadLocalScheduledReminders();
  const next = existing.filter((r) => r.id !== id);
  if (typeof window !== "undefined") {
    localStorage.setItem(KEYS.SCHEDULED_REMINDERS, JSON.stringify(next));
  }

  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    await supabase.from("scheduled_reminders").delete().eq("id", id);
  }
  return next;
}
