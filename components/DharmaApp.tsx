"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlarmClock,
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  CheckSquare,
  Flame,
  HandHeart,
  Home,
  Mic,
  Plus,
  Trash2,
  UserCheck,
  UserPlus,
  Wallet,
  X,
} from "lucide-react";
import { COPY } from "@/lib/i18n";
import {
  addTransactions,
  calculateStreak,
  deleteScheduledReminder,
  deleteTransaction,
  fetchScheduledReminders,
  fetchTransactions,
  loadLocalDisciplineMap,
  loadLocalSettings,
  loadTodayDiscipline,
  saveScheduledReminder,
  saveSettings,
  saveTodayDiscipline,
  setAuthenticatedUserId,
} from "@/lib/storage";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import {
  AppSettings,
  calculateDisciplineScore,
  createEmptyDiscipline,
  DailyDiscipline,
  DEFAULT_SETTINGS,
  getTodayKey,
  ParsedVoiceItem,
  ScheduledReminder,
  Transaction,
  TransactionType,
} from "@/lib/types";
import { AuthModal } from "./AuthModal";
import { DisciplineChecklist } from "./DisciplineChecklist";
import { InstallPromptBanner } from "./InstallPromptBanner";
import { ReminderSettings } from "./ReminderSettings";
import { SchedulePlanner } from "./SchedulePlanner";
import { VoiceMicModal } from "./VoiceMicModal";

type TabId = "dashboard" | "discipline" | "ledger" | "reminders";

export function DharmaApp() {
  const [activeTab, setActiveTab] = useState<TabId>("dashboard");
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [todayKey, setTodayKey] = useState("");
  const [discipline, setDiscipline] = useState<DailyDiscipline>(() =>
    createEmptyDiscipline("")
  );
  const [streak, setStreak] = useState(0);
  const [micOpen, setMicOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [scheduledReminders, setScheduledReminders] = useState<
    ScheduledReminder[]
  >([]);
  const [activePopup, setActivePopup] = useState<{
    title: string;
    body: string;
  } | null>(null);

  // Manual entry form state
  const [manualType, setManualType] = useState<TransactionType>("expense");
  const [manualAmount, setManualAmount] = useState("");
  const [manualCategory, setManualCategory] = useState("");
  const [manualNote, setManualNote] = useState("");

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setTodayKey(getTodayKey());
      setSettings(loadLocalSettings());
      setDiscipline(loadTodayDiscipline());
      setStreak(calculateStreak(loadLocalDisciplineMap()));
    });

    fetchTransactions().then((txs) => {
      if (active) setTransactions(txs);
    });
    fetchScheduledReminders().then((rems) => {
      if (active) setScheduledReminders(rems);
    });

    const supabase = getSupabaseBrowserClient();
    let subscription: { unsubscribe: () => void } | null = null;
    if (supabase) {
      supabase.auth.getSession().then(({ data }) => {
        if (!active) return;
        const user = data.session?.user;
        setAuthenticatedUserId(user?.id ?? null);
        setUserEmail(user?.email ?? null);
        setAuthChecked(true);
        if (user?.id) {
          fetchTransactions().then((txs) => active && setTransactions(txs));
          fetchScheduledReminders().then(
            (rems) => active && setScheduledReminders(rems)
          );
        }
      });

      const { data: listener } = supabase.auth.onAuthStateChange(
        (_event, session) => {
          if (!active) return;
          const user = session?.user;
          setAuthenticatedUserId(user?.id ?? null);
          setUserEmail(user?.email ?? null);
          setAuthChecked(true);
          fetchTransactions().then((txs) => active && setTransactions(txs));
          fetchScheduledReminders().then(
            (rems) => active && setScheduledReminders(rems)
          );
        }
      );
      subscription = listener.subscription;
    } else {
      Promise.resolve().then(() => active && setAuthChecked(true));
    }

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, []);

  // Precision client-side scheduler for exact pre-reminders (2m, 5m, 10m, 15m, 30m, 0m)
  useEffect(() => {
    if (scheduledReminders.length === 0) return;

    const playChime = () => {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(660, ctx.currentTime);
        osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.5);
      } catch {
        // Ignore audio errors if blocked by autoplay policy
      }
    };

    const checkSchedule = async () => {
      const now = new Date();
      const dateKey = getTodayKey();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();

      let firedMap: Record<string, boolean> = {};
      try {
        firedMap = JSON.parse(
          localStorage.getItem("ddt_fired_alerts") || "{}"
        );
      } catch {
        firedMap = {};
      }

      for (const rem of scheduledReminders) {
        if (!rem.enabled) continue;
        const [h, m] = rem.targetTime.split(":").map(Number);
        const targetMinutes = (h || 0) * 60 + (m || 0);

        for (const offset of rem.offsetsMinutes) {
          const triggerMinutes = (targetMinutes - offset + 1440) % 1440;
          if (currentMinutes !== triggerMinutes) continue;

          const fireKey = `${dateKey}:${rem.id}:${offset}`;
          if (firedMap[fireKey]) continue;

          firedMap[fireKey] = true;
          localStorage.setItem("ddt_fired_alerts", JSON.stringify(firedMap));

          const title =
            offset === 0
              ? `🔔 समय हो गया (${rem.targetTime}) — ${rem.title}`
              : `⏰ ${offset} मिनट बाकी — ${rem.title}`;
          const body =
            offset === 0
              ? `अभी "${rem.title}" करने का समय है!`
              : `${rem.targetTime} बजे "${rem.title}" का समय तय है।`;

          setActivePopup({ title, body });
          if (typeof navigator !== "undefined" && navigator.vibrate) {
            navigator.vibrate([250, 100, 250, 100, 300]);
          }
          playChime();

          if (
            typeof window !== "undefined" &&
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            if ("serviceWorker" in navigator) {
              const reg = await navigator.serviceWorker.ready;
              await reg.showNotification(title, {
                body,
                icon: "/icon-192.svg",
                tag: `rem-${rem.id}-${offset}`,
                requireInteraction: true,
              });
            } else {
              new Notification(title, { body });
            }
          }
        }
      }
    };

    checkSchedule();
    const timer = setInterval(checkSchedule, 15000);
    return () => clearInterval(timer);
  }, [scheduledReminders]);

  const lang = settings.language;
  const t = COPY[lang];

  const stats = useMemo(() => {
    let todayIncome = 0;
    let todayExpense = 0;
    let totalPartnerFund = 0;

    for (const tx of transactions) {
      totalPartnerFund += tx.partnerShareAmount || 0;
      if (todayKey && tx.createdAt.slice(0, 10) === todayKey) {
        if (tx.type === "income") todayIncome += tx.amount;
        else todayExpense += tx.amount;
      }
    }

    return {
      todayIncome,
      todayExpense,
      netBalance: todayIncome - todayExpense,
      totalPartnerFund,
      disciplineScore: calculateDisciplineScore(discipline),
    };
  }, [transactions, discipline, todayKey]);

  const handleUpdateSettings = async (next: AppSettings) => {
    setSettings(next);
    await saveSettings(next);
  };

  const handleDisciplineChange = async (next: DailyDiscipline) => {
    setDiscipline(next);
    await saveTodayDiscipline(next);
    const map = loadLocalDisciplineMap();
    map[next.date] = next;
    setStreak(calculateStreak(map));
  };

  const handleSaveParsedItems = async (items: ParsedVoiceItem[]) => {
    const prepared = items.map((item) => ({
      ...item,
      partnerShareAmount:
        item.type === "income"
          ? Math.round((item.amount * settings.partnerSharePercent) / 100)
          : 0,
    }));
    const updated = await addTransactions(prepared);
    setTransactions(updated);
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(manualAmount);
    if (!Number.isFinite(amount) || amount <= 0) return;

    await handleSaveParsedItems([
      {
        type: manualType,
        amount,
        category:
          manualCategory.trim() ||
          (manualType === "income" ? "Income" : "General Expense"),
        note: manualNote.trim() || manualCategory.trim() || manualType,
      },
    ]);

    setManualAmount("");
    setManualCategory("");
    setManualNote("");
  };

  const handleDeleteTx = async (id: string) => {
    const updated = await deleteTransaction(id);
    setTransactions(updated);
  };

  const handleSaveReminder = async (
    item: Omit<ScheduledReminder, "id" | "createdAt"> & { id?: string }
  ) => {
    const updated = await saveScheduledReminder(item);
    setScheduledReminders(updated);
  };

  const handleSaveManyReminders = async (
    items: (Omit<ScheduledReminder, "id" | "createdAt"> & { id?: string })[]
  ) => {
    let latest = scheduledReminders;
    for (const item of items) {
      latest = await saveScheduledReminder(item);
    }
    setScheduledReminders(latest);
  };

  const handleDeleteReminder = async (id: string) => {
    const updated = await deleteScheduledReminder(id);
    setScheduledReminders(updated);
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-4">
        <p className="text-sm font-medium text-stone-500">
          {lang === "hi" ? "लोड हो रहा है..." : "Loading..."}
        </p>
      </div>
    );
  }

  if (getSupabaseBrowserClient() && !userEmail) {
    return (
      <AuthModal
        open
        fullscreen
        onClose={() => {}}
        language={lang}
        userEmail={null}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-900">
      {/* In-App Pop-up Alert Banner */}
      {activePopup && (
        <div className="fixed top-3 inset-x-0 z-50 mx-auto max-w-md px-4">
          <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 shadow-xl">
            <AlarmClock className="h-5 w-5 shrink-0 text-amber-700 mt-0.5 animate-bounce" />
            <div className="flex-1">
              <p className="text-sm font-bold text-amber-950">
                {activePopup.title}
              </p>
              <p className="mt-0.5 text-xs text-amber-900">{activePopup.body}</p>
            </div>
            <button
              type="button"
              onClick={() => setActivePopup(null)}
              className="rounded-full p-1 text-amber-800 hover:bg-amber-200/60"
              aria-label="Dismiss alert"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-lg px-4 pt-4 pb-28">
        {/* Top Header */}
        <header className="mb-5 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-stone-900">
              {t.appName}
            </h1>
            <p className="text-xs text-stone-500">{t.subtitle}</p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                userEmail
                  ? "bg-emerald-100 text-emerald-800"
                  : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
              }`}
              title={userEmail || "Account Sign In"}
            >
              {userEmail ? (
                <>
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>{lang === "hi" ? "अकाउंट" : "Account"}</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>{lang === "hi" ? "लॉगिन" : "Sign In"}</span>
                </>
              )}
            </button>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
              <Flame className="h-3.5 w-3.5 text-amber-600" />
              {streak} {t.stats.days}
            </span>
            <button
              type="button"
              onClick={() =>
                handleUpdateSettings({
                  ...settings,
                  language: lang === "hi" ? "en" : "hi",
                })
              }
              className="rounded-full border border-stone-200 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 shadow-2xs hover:bg-stone-50"
            >
              {lang === "hi" ? "EN" : "हिन्दी"}
            </button>
          </div>
        </header>

        <InstallPromptBanner language={lang} />

        {/* DASHBOARD TAB */}
        {activeTab === "dashboard" && (
          <div className="space-y-4">
            {/* Partner / Charity Fund Hero Card */}
            <div className="rounded-3xl bg-gradient-to-br from-amber-600 via-amber-500 to-orange-500 p-5 text-white shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <HandHeart className="h-5 w-5 text-amber-100" />
                  <span className="text-xs font-medium text-amber-50">
                    {t.stats.partnerFund} ({settings.partnerSharePercent}%)
                  </span>
                </div>
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold">
                  Seva / Daan
                </span>
              </div>
              <p className="mt-2 text-3xl font-bold tracking-tight">
                ₹{stats.totalPartnerFund.toLocaleString("en-IN")}
              </p>
            </div>

            {/* Income / Expense / Net Grid */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl border border-stone-200/80 bg-white p-3 shadow-2xs">
                <div className="flex items-center gap-1 text-[11px] font-medium text-stone-500">
                  <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-600" />
                  {t.stats.todayIncome}
                </div>
                <p className="mt-1 text-base font-bold text-emerald-700">
                  ₹{stats.todayIncome.toLocaleString("en-IN")}
                </p>
              </div>

              <div className="rounded-2xl border border-stone-200/80 bg-white p-3 shadow-2xs">
                <div className="flex items-center gap-1 text-[11px] font-medium text-stone-500">
                  <ArrowUpRight className="h-3.5 w-3.5 text-rose-600" />
                  {t.stats.todayExpense}
                </div>
                <p className="mt-1 text-base font-bold text-rose-700">
                  ₹{stats.todayExpense.toLocaleString("en-IN")}
                </p>
              </div>

              <div className="rounded-2xl border border-stone-200/80 bg-white p-3 shadow-2xs">
                <div className="flex items-center gap-1 text-[11px] font-medium text-stone-500">
                  <Wallet className="h-3.5 w-3.5 text-amber-600" />
                  {t.stats.netBalance}
                </div>
                <p className="mt-1 text-base font-bold text-stone-900">
                  ₹{stats.netBalance.toLocaleString("en-IN")}
                </p>
              </div>
            </div>

            {/* Discipline Progress Card */}
            <button
              type="button"
              onClick={() => setActiveTab("discipline")}
              className="w-full rounded-3xl border border-stone-200/80 bg-white p-4 text-left shadow-2xs transition hover:border-amber-300"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-stone-900">
                  {t.stats.disciplineScore}
                </span>
                <span className="text-sm font-bold text-amber-700">
                  {stats.disciplineScore}%
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all"
                  style={{ width: `${stats.disciplineScore}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-stone-500">
                {lang === "hi"
                  ? "सुबह की प्लानिंग, 5 लोगों की सराहना और रात्रि समीक्षा पूरी करें →"
                  : "Complete morning planning, 5 appreciations & night review →"}
              </p>
            </button>

            {/* Recent Transactions Preview */}
            <div className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-stone-900">
                  {t.ledger.recentTransactions}
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("ledger")}
                  className="text-xs font-medium text-amber-700 hover:underline"
                >
                  {lang === "hi" ? "सभी देखें" : "View all"}
                </button>
              </div>

              {transactions.length === 0 ? (
                <p className="py-4 text-center text-xs text-stone-400">
                  {t.ledger.noTransactions}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {transactions.slice(0, 4).map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between rounded-2xl bg-stone-50 px-3 py-2.5"
                    >
                      <div>
                        <p className="text-xs font-semibold text-stone-800">
                          {tx.category}
                        </p>
                        <p className="text-[11px] text-stone-500 line-clamp-1">
                          {tx.note}
                        </p>
                        {tx.partnerShareAmount > 0 && (
                          <p className="text-[10px] font-medium text-amber-700">
                            {t.ledger.partnerCut}: ₹
                            {tx.partnerShareAmount.toLocaleString("en-IN")}
                          </p>
                        )}
                      </div>
                      <span
                        className={`text-sm font-bold ${
                          tx.type === "income"
                            ? "text-emerald-700"
                            : "text-rose-700"
                        }`}
                      >
                        {tx.type === "income" ? "+" : "-"}₹
                        {tx.amount.toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* DISCIPLINE CHECKLIST & SCHEDULE TAB */}
        {activeTab === "discipline" && (
          <div className="space-y-6">
            <SchedulePlanner
              reminders={scheduledReminders}
              language={lang}
              onSave={handleSaveReminder}
              onSaveMany={handleSaveManyReminders}
              onDelete={handleDeleteReminder}
            />
            <DisciplineChecklist
              discipline={discipline}
              language={lang}
              onChange={handleDisciplineChange}
            />
          </div>
        )}

        {/* LEDGER TAB */}
        {activeTab === "ledger" && (
          <div className="space-y-4">
            <form
              onSubmit={handleManualSubmit}
              className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs space-y-3"
            >
              <div className="flex rounded-xl bg-stone-100 p-1">
                <button
                  type="button"
                  onClick={() => setManualType("expense")}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                    manualType === "expense"
                      ? "bg-white text-rose-700 shadow-2xs"
                      : "text-stone-600"
                  }`}
                >
                  {t.ledger.expense}
                </button>
                <button
                  type="button"
                  onClick={() => setManualType("income")}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                    manualType === "income"
                      ? "bg-white text-emerald-700 shadow-2xs"
                      : "text-stone-600"
                  }`}
                >
                  {t.ledger.income}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="number"
                  required
                  min={1}
                  value={manualAmount}
                  onChange={(e) => setManualAmount(e.target.value)}
                  placeholder={t.ledger.amount}
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm focus:border-amber-500 focus:bg-white focus:outline-none"
                />
                <input
                  type="text"
                  value={manualCategory}
                  onChange={(e) => setManualCategory(e.target.value)}
                  placeholder={t.ledger.category}
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm focus:border-amber-500 focus:bg-white focus:outline-none"
                />
              </div>

              <input
                type="text"
                value={manualNote}
                onChange={(e) => setManualNote(e.target.value)}
                placeholder={t.ledger.note}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm focus:border-amber-500 focus:bg-white focus:outline-none"
              />

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-stone-900 py-2.5 text-sm font-semibold text-white hover:bg-stone-800"
              >
                <Plus className="h-4 w-4" />
                {t.ledger.save}
              </button>
            </form>

            <div className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs space-y-2.5">
              <h2 className="text-sm font-semibold text-stone-900">
                {t.ledger.recentTransactions}
              </h2>
              {transactions.length === 0 ? (
                <p className="py-6 text-center text-xs text-stone-400">
                  {t.ledger.noTransactions}
                </p>
              ) : (
                transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between rounded-2xl bg-stone-50 px-3 py-2.5"
                  >
                    <div>
                      <p className="text-xs font-semibold text-stone-800">
                        {tx.category}
                      </p>
                      <p className="text-[11px] text-stone-500">{tx.note}</p>
                      {tx.partnerShareAmount > 0 && (
                        <p className="text-[10px] font-medium text-amber-700">
                          {t.ledger.partnerCut}: ₹
                          {tx.partnerShareAmount.toLocaleString("en-IN")}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`text-sm font-bold ${
                          tx.type === "income"
                            ? "text-emerald-700"
                            : "text-rose-700"
                        }`}
                      >
                        {tx.type === "income" ? "+" : "-"}₹
                        {tx.amount.toLocaleString("en-IN")}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteTx(tx.id)}
                        className="rounded-lg p-1 text-stone-400 hover:bg-stone-200 hover:text-rose-600"
                        aria-label="Delete transaction"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* REMINDERS TAB */}
        {activeTab === "reminders" && (
          <ReminderSettings
            settings={settings}
            language={lang}
            onUpdateSettings={handleUpdateSettings}
          />
        )}
      </div>

      {/* Bottom Navigation + Floating Center Mic */}
      <nav className="fixed bottom-0 inset-x-0 z-40 border-t border-stone-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-lg items-center justify-around px-2 py-2">
          <button
            type="button"
            onClick={() => setActiveTab("dashboard")}
            className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[11px] font-medium ${
              activeTab === "dashboard" ? "text-amber-700" : "text-stone-500"
            }`}
          >
            <Home className="h-5 w-5" />
            {t.tabs.dashboard}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("discipline")}
            className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[11px] font-medium ${
              activeTab === "discipline" ? "text-amber-700" : "text-stone-500"
            }`}
          >
            <CheckSquare className="h-5 w-5" />
            {t.tabs.discipline}
          </button>

          <button
            type="button"
            onClick={() => setMicOpen(true)}
            aria-label="Voice Expense & Income"
            className="-mt-7 flex h-14 w-14 items-center justify-center rounded-full bg-amber-600 text-white shadow-lg ring-4 ring-[#FAF8F5] transition hover:bg-amber-700 active:scale-95"
          >
            <Mic className="h-6 w-6" />
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("ledger")}
            className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[11px] font-medium ${
              activeTab === "ledger" ? "text-amber-700" : "text-stone-500"
            }`}
          >
            <Wallet className="h-5 w-5" />
            {t.tabs.ledger}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("reminders")}
            className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[11px] font-medium ${
              activeTab === "reminders" ? "text-amber-700" : "text-stone-500"
            }`}
          >
            <Bell className="h-5 w-5" />
            {t.tabs.reminders}
          </button>
        </div>
      </nav>

      <VoiceMicModal
        open={micOpen}
        onClose={() => setMicOpen(false)}
        language={lang}
        partnerSharePercent={settings.partnerSharePercent}
        onSaveItems={handleSaveParsedItems}
      />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        language={lang}
        userEmail={userEmail}
      />
    </div>
  );
}
