import { getSupabaseBrowserClient } from "./supabase";
import {
  AppSettings,
  calculateDisciplineScore,
  createEmptyDiscipline,
  DailyDiscipline,
  DEFAULT_SETTINGS,
  getTodayKey,
  ScheduledReminder,
  ShoppingItem,
  Transaction,
} from "./types";

const KEYS = {
  DEVICE_ID: "ddt_device_id",
  SETTINGS: "ddt_settings",
  TRANSACTIONS: "ddt_transactions",
  DISCIPLINE: "ddt_discipline_map",
  SCHEDULED_REMINDERS: "ddt_scheduled_reminders",
  SHOPPING_ITEMS: "ddt_shopping_items",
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

function scopedKey(base: string): string {
  if (typeof window === "undefined") return base;
  return `${base}_${getDeviceId()}`;
}

export function loadLocalSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(scopedKey(KEYS.SETTINGS));
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function fetchUserSettings(): Promise<AppSettings> {
  const local = loadLocalSettings();
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return local;

  const deviceId = getDeviceId();
  const { data, error } = await supabase
    .from("user_settings")
    .select("*")
    .eq("device_id", deviceId)
    .maybeSingle();

  if (error || !data) return local;

  const mapped: AppSettings = {
    partnerSharePercent: Number(data.partner_share_percent ?? 10),
    morningTime: data.morning_time || "07:00",
    afternoonTime: data.afternoon_time || "14:00",
    nightTime: data.night_time || "21:30",
    timezone: data.timezone || "Asia/Kolkata",
    notificationsEnabled: local.notificationsEnabled,
    language: data.language === "en" ? "en" : "hi",
  };

  if (typeof window !== "undefined") {
    localStorage.setItem(scopedKey(KEYS.SETTINGS), JSON.stringify(mapped));
  }
  return mapped;
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  if (typeof window !== "undefined") {
    localStorage.setItem(scopedKey(KEYS.SETTINGS), JSON.stringify(settings));
  }
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;

  const deviceId = getDeviceId();
  const { error } = await supabase.from("user_settings").upsert(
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
  if (error) throw new Error(error.message);
}

export function loadLocalTransactions(): Transaction[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(scopedKey(KEYS.TRANSACTIONS));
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
    .limit(200);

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
    localStorage.setItem(scopedKey(KEYS.TRANSACTIONS), JSON.stringify(mapped));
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
    localStorage.setItem(scopedKey(KEYS.TRANSACTIONS), JSON.stringify(next));
  }

  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    const deviceId = getDeviceId();
    const { error } = await supabase.from("transactions").insert(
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
    if (error) throw new Error(error.message);
  }

  return next;
}

export async function deleteTransaction(id: string): Promise<Transaction[]> {
  const existing = loadLocalTransactions();
  const next = existing.filter((t) => t.id !== id);
  if (typeof window !== "undefined") {
    localStorage.setItem(scopedKey(KEYS.TRANSACTIONS), JSON.stringify(next));
  }
  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    const { error } = await supabase.from("transactions").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }
  return next;
}

export function loadLocalDisciplineMap(): Record<string, DailyDiscipline> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(scopedKey(KEYS.DISCIPLINE));
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export async function fetchDisciplineMap(): Promise<
  Record<string, DailyDiscipline>
> {
  const local = loadLocalDisciplineMap();
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return local;

  const deviceId = getDeviceId();
  const { data, error } = await supabase
    .from("daily_discipline")
    .select("*")
    .eq("device_id", deviceId)
    .order("entry_date", { ascending: false })
    .limit(60);

  if (error || !data) return local;

  const map: Record<string, DailyDiscipline> = { ...local };
  for (const row of data) {
    map[row.entry_date] = {
      date: row.entry_date,
      morningPlanning: Boolean(row.morning_planning),
      priorityTasks: Array.isArray(row.priority_tasks)
        ? row.priority_tasks
        : createEmptyDiscipline(row.entry_date).priorityTasks,
      appreciationCount: Number(row.appreciation_count || 0),
      zeroGossip: Boolean(row.zero_gossip),
      selfUpgradeNote: row.self_upgrade_note || "",
      nightReview: Boolean(row.night_review),
    };
  }

  if (typeof window !== "undefined") {
    localStorage.setItem(scopedKey(KEYS.DISCIPLINE), JSON.stringify(map));
  }
  return map;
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
    localStorage.setItem(scopedKey(KEYS.DISCIPLINE), JSON.stringify(map));
  }

  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;

  const deviceId = getDeviceId();
  const { error } = await supabase.from("daily_discipline").upsert(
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
  if (error) throw new Error(error.message);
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
    const raw = localStorage.getItem(scopedKey(KEYS.SCHEDULED_REMINDERS));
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
    scheduleDate: row.schedule_date || null,
    completedDates: Array.isArray(row.completed_dates)
      ? row.completed_dates
      : [],
    enabled: Boolean(row.enabled),
    createdAt: row.created_at,
  }));

  if (typeof window !== "undefined") {
    localStorage.setItem(
      scopedKey(KEYS.SCHEDULED_REMINDERS),
      JSON.stringify(mapped)
    );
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
    scheduleDate: item.scheduleDate ?? null,
    completedDates: item.completedDates ?? [],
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
    localStorage.setItem(
      scopedKey(KEYS.SCHEDULED_REMINDERS),
      JSON.stringify(next)
    );
  }

  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    const deviceId = getDeviceId();
    const { error } = await supabase.from("scheduled_reminders").upsert(
      {
        id: record.id,
        device_id: deviceId,
        title: record.title,
        target_time: record.targetTime,
        offsets_minutes: record.offsetsMinutes,
        schedule_date: record.scheduleDate,
        completed_dates: record.completedDates,
        enabled: record.enabled,
      },
      { onConflict: "id" }
    );
    if (error) throw new Error(error.message);
  }

  return next;
}

export async function deleteScheduledReminder(
  id: string
): Promise<ScheduledReminder[]> {
  const existing = loadLocalScheduledReminders();
  const next = existing.filter((r) => r.id !== id);
  if (typeof window !== "undefined") {
    localStorage.setItem(
      scopedKey(KEYS.SCHEDULED_REMINDERS),
      JSON.stringify(next)
    );
  }

  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    const { error } = await supabase
      .from("scheduled_reminders")
      .delete()
      .eq("id", id);
    if (error) throw new Error(error.message);
  }
  return next;
}

export function loadLocalShoppingItems(): ShoppingItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(scopedKey(KEYS.SHOPPING_ITEMS));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function fetchShoppingItems(): Promise<ShoppingItem[]> {
  const local = loadLocalShoppingItems();
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return local;

  const deviceId = getDeviceId();
  const { data, error } = await supabase
    .from("shopping_items")
    .select("*")
    .eq("device_id", deviceId)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error || !data) return local;

  const mapped: ShoppingItem[] = data.map((row) => ({
    id: row.id,
    name: row.name,
    bought: Boolean(row.bought),
    createdAt: row.created_at,
  }));

  if (typeof window !== "undefined") {
    localStorage.setItem(scopedKey(KEYS.SHOPPING_ITEMS), JSON.stringify(mapped));
  }
  return mapped;
}

export async function addShoppingItems(names: string[]): Promise<ShoppingItem[]> {
  const now = new Date().toISOString();
  const created: ShoppingItem[] = names
    .map((n) => n.trim())
    .filter(Boolean)
    .map((name) => ({
      id:
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `shop_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name,
      bought: false,
      createdAt: now,
    }));

  if (created.length === 0) return loadLocalShoppingItems();

  const existing = loadLocalShoppingItems();
  const next = [...created, ...existing];
  if (typeof window !== "undefined") {
    localStorage.setItem(scopedKey(KEYS.SHOPPING_ITEMS), JSON.stringify(next));
  }

  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    const deviceId = getDeviceId();
    const { error } = await supabase.from("shopping_items").insert(
      created.map((item) => ({
        id: item.id,
        device_id: deviceId,
        name: item.name,
        bought: item.bought,
        created_at: item.createdAt,
      }))
    );
    if (error) throw new Error(error.message);
  }

  return next;
}

export async function toggleShoppingItem(id: string): Promise<ShoppingItem[]> {
  const existing = loadLocalShoppingItems();
  let nextBought = false;
  const next = existing.map((item) => {
    if (item.id === id) {
      nextBought = !item.bought;
      return { ...item, bought: nextBought };
    }
    return item;
  });

  if (typeof window !== "undefined") {
    localStorage.setItem(scopedKey(KEYS.SHOPPING_ITEMS), JSON.stringify(next));
  }

  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    const { error } = await supabase
      .from("shopping_items")
      .update({ bought: nextBought })
      .eq("id", id);
    if (error) throw new Error(error.message);
  }

  return next;
}

export async function deleteShoppingItem(id: string): Promise<ShoppingItem[]> {
  const existing = loadLocalShoppingItems();
  const next = existing.filter((item) => item.id !== id);
  if (typeof window !== "undefined") {
    localStorage.setItem(scopedKey(KEYS.SHOPPING_ITEMS), JSON.stringify(next));
  }

  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    const { error } = await supabase
      .from("shopping_items")
      .delete()
      .eq("id", id);
    if (error) throw new Error(error.message);
  }

  return next;
}

export async function clearBoughtShoppingItems(): Promise<ShoppingItem[]> {
  const existing = loadLocalShoppingItems();
  const boughtIds = existing.filter((i) => i.bought).map((i) => i.id);
  const next = existing.filter((i) => !i.bought);

  if (typeof window !== "undefined") {
    localStorage.setItem(scopedKey(KEYS.SHOPPING_ITEMS), JSON.stringify(next));
  }

  const supabase = getSupabaseBrowserClient();
  if (supabase && boughtIds.length > 0) {
    const { error } = await supabase
      .from("shopping_items")
      .delete()
      .in("id", boughtIds);
    if (error) throw new Error(error.message);
  }

  return next;
}

export async function submitFeatureRequest(
  title: string,
  details: string,
  userEmail: string | null
): Promise<void> {
  const entry = {
    id:
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `req_${Date.now()}`,
    device_id: getDeviceId(),
    user_email: userEmail,
    title: title.trim(),
    details: details.trim(),
    created_at: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    try {
      const existing = JSON.parse(
        localStorage.getItem("ddt_feature_requests") || "[]"
      );
      localStorage.setItem(
        "ddt_feature_requests",
        JSON.stringify([entry, ...existing])
      );
    } catch {
      // Ignore localStorage quota errors
    }
  }

  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    const { error } = await supabase.from("feature_requests").insert(entry);
    if (error) throw new Error(error.message);
  }
}
