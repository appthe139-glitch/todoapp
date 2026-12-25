"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlarmClock,
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  Calendar,
  CheckSquare,
  Clock,
  Flame,
  HandHeart,
  Home,
  Menu,
  Mic,
  Plus,
  Share2,
  ShoppingBag,
  Trash2,
  Volume2,
  Wallet,
  X,
} from "lucide-react";
import { playLoudChime, speakReminder } from "@/lib/alertSound";
import { COPY } from "@/lib/i18n";
import {
  addShoppingItems,
  addTransactions,
  calculateStreak,
  clearBoughtShoppingItems,
  deleteScheduledReminder,
  deleteShoppingItem,
  deleteTransaction,
  fetchDisciplineMap,
  fetchScheduledReminders,
  fetchShoppingItems,
  fetchTransactions,
  fetchUserSettings,
  getDeviceId,
  loadLocalDisciplineMap,
  loadLocalSettings,
  loadTodayDiscipline,
  saveScheduledReminder,
  saveSettings,
  saveTodayDiscipline,
  setAuthenticatedUserId,
  toggleShoppingItem,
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
  ShoppingItem,
  Transaction,
  TransactionType,
} from "@/lib/types";
import { AnalyticsPanel } from "./AnalyticsPanel";
import { AuthModal } from "./AuthModal";
import { DisciplineChecklist } from "./DisciplineChecklist";
import { FocusTimer } from "./FocusTimer";
import { InstallPromptBanner } from "./InstallPromptBanner";
import { MenuDrawer } from "./MenuDrawer";
import { NityaLogo } from "./NityaLogo";
import { OnboardingModal } from "./OnboardingModal";
import { ReminderSettings } from "./ReminderSettings";
import { SchedulePlanner } from "./SchedulePlanner";
import { SevaPayoutModal } from "./SevaPayoutModal";
import { ShoppingList } from "./ShoppingList";
import { SplashScreen } from "./SplashScreen";
import { VoiceMicModal } from "./VoiceMicModal";

type TabId = "dashboard" | "discipline" | "shopping" | "ledger" | "reminders";

export function DharmaApp() {
  const [activeTab, setActiveTab] = useState<TabId>("dashboard");
  const [disciplineSection, setDisciplineSection] = useState<
    "schedule" | "rules" | "timer"
  >("schedule");
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [todayKey, setTodayKey] = useState("");
  const [selectedLedgerDate, setSelectedLedgerDate] = useState("");
  const [showAllLedgerDates, setShowAllLedgerDates] = useState(false);
  const [selectedScheduleDate, setSelectedScheduleDate] = useState("");
  const [discipline, setDiscipline] = useState<DailyDiscipline>(() =>
    createEmptyDiscipline("")
  );
  const [streak, setStreak] = useState(0);
  const [micOpen, setMicOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sevaOpen, setSevaOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [guestView, setGuestView] = useState<"splash" | "auth">("splash");
  const [guestAuthMode, setGuestAuthMode] = useState<"signin" | "signup">(
    "signup"
  );
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [shareNotice, setShareNotice] = useState<string | null>(null);
  const [shoppingItems, setShoppingItems] = useState<ShoppingItem[]>([]);
  const [disciplineMap, setDisciplineMap] = useState<
    Record<string, DailyDiscipline>
  >({});
  const [scheduledReminders, setScheduledReminders] = useState<
    ScheduledReminder[]
  >([]);
  const [activePopup, setActivePopup] = useState<{
    title: string;
    body: string;
    speakText: string;
  } | null>(null);

  // Manual entry form state
  const [manualType, setManualType] = useState<TransactionType>("expense");
  const [manualAmount, setManualAmount] = useState("");
  const [manualCategory, setManualCategory] = useState("");
  const [manualNote, setManualNote] = useState("");

  useEffect(() => {
    let active = true;
    const syncAll = async () => {
      const [loadedSettings, loadedMap, txs, rems, shop] = await Promise.all([
        fetchUserSettings(),
        fetchDisciplineMap(),
        fetchTransactions(),
        fetchScheduledReminders(),
        fetchShoppingItems(),
      ]);
      if (!active) return;
      const key = getTodayKey();
      setTodayKey(key);
      setSelectedLedgerDate((prev) => prev || key);
      setSelectedScheduleDate((prev) => prev || key);
      setSettings(loadedSettings);
      setDisciplineMap(loadedMap);
      setDiscipline(loadedMap[key] || createEmptyDiscipline(key));
      setStreak(calculateStreak(loadedMap));
      setTransactions(txs);
      setScheduledReminders(rems);
      setShoppingItems(shop);

      const onboardedKey = `ddt_onboarded_${getDeviceId()}`;
      if (!localStorage.getItem(onboardedKey)) {
        setOnboardingOpen(true);
      }
    };

    Promise.resolve().then(() => {
      if (!active) return;
      const key = getTodayKey();
      setTodayKey(key);
      setSelectedLedgerDate((prev) => prev || key);
      setSelectedScheduleDate((prev) => prev || key);
      setSettings(loadLocalSettings());
      setDiscipline(loadTodayDiscipline());
      const localMap = loadLocalDisciplineMap();
      setDisciplineMap(localMap);
      setStreak(calculateStreak(localMap));
    });

    // Auto-refresh at midnight when the day changes
    const dayWatcher = setInterval(() => {
      const current = getTodayKey();
      setTodayKey((prev) => {
        if (prev && prev !== current) {
          setSelectedLedgerDate(current);
          setSelectedScheduleDate(current);
          setDiscipline(
            loadLocalDisciplineMap()[current] || createEmptyDiscipline(current)
          );
          return current;
        }
        return prev;
      });
    }, 30000);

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
          syncAll().catch(() => {});
        }
      });

      const { data: listener } = supabase.auth.onAuthStateChange(
        (event, session) => {
          if (!active) return;
          const user = session?.user;
          setAuthenticatedUserId(user?.id ?? null);
          setUserEmail(user?.email ?? null);
          setAuthChecked(true);
          if (event === "PASSWORD_RECOVERY") {
            setPasswordRecovery(true);
            setAuthOpen(true);
          }
          if (user?.id) {
            syncAll().catch(() => {});
          }
        }
      );
      subscription = listener.subscription;
    } else {
      Promise.resolve().then(() => {
        if (active) {
          setAuthChecked(true);
          syncAll().catch(() => {});
        }
      });
    }

    return () => {
      active = false;
      clearInterval(dayWatcher);
      subscription?.unsubscribe();
    };
  }, []);

  // Precision client-side scheduler for exact pre-reminders (2m, 5m, 10m, 15m, 30m, 0m)
  useEffect(() => {
    if (scheduledReminders.length === 0) return;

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
        if (rem.scheduleDate && rem.scheduleDate !== dateKey) continue;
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
              ? `🔔 अभी का काम (${rem.targetTime}): ${rem.title}`
              : `⏰ ${offset} मिनट बाकी — ${rem.title}`;
          const body =
            offset === 0
              ? `समय हो गया है! अभी "${rem.title}" शुरू करें।`
              : `${rem.targetTime} बजे "${rem.title}" करना है। तैयार हो जाएँ।`;
          const speakText =
            settings.language === "hi"
              ? offset === 0
                ? `ध्यान दें। अभी ${rem.title} करने का समय हो गया है।`
                : `ध्यान दें। ${offset} मिनट बाद ${rem.title} का समय है।`
              : offset === 0
                ? `Reminder. It is time for ${rem.title}.`
                : `Reminder. ${offset} minutes until ${rem.title}.`;

          setActivePopup({ title, body, speakText });
          if (typeof navigator !== "undefined" && navigator.vibrate) {
            navigator.vibrate([250, 100, 250, 100, 300]);
          }
          playLoudChime();
          speakReminder(speakText, settings.language);

          if (
            typeof window !== "undefined" &&
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            if ("serviceWorker" in navigator) {
              const reg = await navigator.serviceWorker.ready;
              await reg.showNotification(title, {
                body,
                icon: "/icon-192.png",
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
  }, [scheduledReminders, settings.language]);

  const lang = settings.language;
  const t = COPY[lang];

  const stats = useMemo(() => {
    let todayIncome = 0;
    let todayExpense = 0;
    let earnedPartnerFund = 0;
    let totalSevaPaid = 0;

    for (const tx of transactions) {
      earnedPartnerFund += tx.partnerShareAmount || 0;
      if (tx.type === "seva") totalSevaPaid += tx.amount;

      if (todayKey && tx.createdAt.slice(0, 10) === todayKey) {
        if (tx.type === "income") todayIncome += tx.amount;
        else if (tx.type === "expense") todayExpense += tx.amount;
      }
    }

    return {
      todayIncome,
      todayExpense,
      netBalance: todayIncome - todayExpense,
      totalPartnerFund: Math.max(0, earnedPartnerFund - totalSevaPaid),
      totalSevaPaid,
      disciplineScore: calculateDisciplineScore(discipline),
    };
  }, [transactions, discipline, todayKey]);

  const activeScheduleDate = selectedScheduleDate || todayKey;
  const activeLedgerDate = selectedLedgerDate || todayKey;

  const punctualityScore = useMemo(() => {
    const activeItems = scheduledReminders.filter(
      (r) => r.enabled && (!r.scheduleDate || r.scheduleDate === activeScheduleDate)
    );
    if (activeItems.length === 0) return 0;
    const doneCount = activeItems.filter((r) =>
      r.completedDates?.includes(activeScheduleDate)
    ).length;
    return Math.round((doneCount / activeItems.length) * 100);
  }, [scheduledReminders, activeScheduleDate]);

  const activeDisciplineForDate = useMemo(() => {
    if (!activeScheduleDate || activeScheduleDate === todayKey) return discipline;
    return disciplineMap[activeScheduleDate] || createEmptyDiscipline(activeScheduleDate);
  }, [activeScheduleDate, todayKey, discipline, disciplineMap]);

  const { filteredTransactions, selectedDateIncome, selectedDateExpense } = useMemo(() => {
    const list = showAllLedgerDates
      ? transactions
      : transactions.filter(
          (tx) => !activeLedgerDate || tx.createdAt.slice(0, 10) === activeLedgerDate
        );
    let inc = 0;
    let exp = 0;
    for (const tx of list) {
      if (tx.type === "income") inc += tx.amount;
      else if (tx.type === "expense") exp += tx.amount;
    }
    return {
      filteredTransactions: list,
      selectedDateIncome: inc,
      selectedDateExpense: exp,
    };
  }, [transactions, showAllLedgerDates, activeLedgerDate]);

  const formatTxTimestamp = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
    return d.toLocaleString(lang === "hi" ? "hi-IN" : "en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const withErrorToast = async (fn: () => Promise<void>) => {
    try {
      setSyncError(null);
      await fn();
    } catch (err) {
      setSyncError(
        err instanceof Error
          ? err.message
          : lang === "hi"
            ? "डेटा सेव करने में त्रुटि आई"
            : "Failed to sync data"
      );
    }
  };

  const handleUpdateSettings = async (next: AppSettings) => {
    setSettings(next);
    await withErrorToast(() => saveSettings(next));
  };

  const handleDisciplineChange = async (next: DailyDiscipline) => {
    setDiscipline(next);
    const updatedMap = { ...disciplineMap, [next.date]: next };
    setDisciplineMap(updatedMap);
    setStreak(calculateStreak(updatedMap));
    await withErrorToast(() => saveTodayDiscipline(next));
  };

  const handleSaveParsedItems = async (items: ParsedVoiceItem[]) => {
    const prepared = items.map((item) => ({
      ...item,
      partnerShareAmount:
        item.type === "income"
          ? Math.round((item.amount * settings.partnerSharePercent) / 100)
          : 0,
    }));
    await withErrorToast(async () => {
      const updated = await addTransactions(prepared);
      setTransactions(updated);
    });
  };

  const handleSaveSeva = async (amount: number, note: string) => {
    await withErrorToast(async () => {
      const updated = await addTransactions([
        {
          type: "seva",
          amount,
          category: "Seva / Daan",
          note,
          partnerShareAmount: 0,
        },
      ]);
      setTransactions(updated);
    });
  };

  const handleSnoozePopup = () => {
    if (!activePopup) return;
    const snap = activePopup;
    setActivePopup(null);
    setTimeout(() => {
      setActivePopup(snap);
      playLoudChime();
      speakReminder(snap.speakText, lang);
    }, 5 * 60 * 1000);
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

  const handleAddShoppingItems = async (names: string[]) => {
    await withErrorToast(async () => {
      const updated = await addShoppingItems(names);
      setShoppingItems(updated);
    });
  };

  const handleToggleShoppingItem = async (id: string) => {
    await withErrorToast(async () => {
      const updated = await toggleShoppingItem(id);
      setShoppingItems(updated);
    });
  };

  const handleDeleteShoppingItem = async (id: string) => {
    await withErrorToast(async () => {
      const updated = await deleteShoppingItem(id);
      setShoppingItems(updated);
    });
  };

  const handleClearBoughtShopping = async () => {
    await withErrorToast(async () => {
      const updated = await clearBoughtShoppingItems();
      setShoppingItems(updated);
    });
  };

  const handleShareApp = async () => {
    const url =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://todoapp-bt5g.vercel.app";
    const shareData = {
      title: "Nitya — Daily Discipline & Voice Ledger",
      text:
        lang === "hi"
          ? "बोलकर हिसाब लिखने, दैनिक शेड्यूल और घर के सामान की लिस्ट के लिए Nitya ऐप आज़माएँ:"
          : "Try Nitya for voice expense logging, smart daily schedule, and home shopping list:",
      url,
    };

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(url);
        setShareNotice(
          lang === "hi" ? "ऐप का लिंक कॉपी हो गया!" : "App link copied!"
        );
        setTimeout(() => setShareNotice(null), 2500);
      } catch {
        setShareNotice(url);
        setTimeout(() => setShareNotice(null), 4000);
      }
    }
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex flex-col items-center justify-center gap-3 p-4">
        <NityaLogo size={64} />
        <p className="text-sm font-medium text-stone-500">
          {lang === "hi" ? "लोड हो रहा है..." : "Loading..."}
        </p>
      </div>
    );
  }

  if (getSupabaseBrowserClient() && !userEmail) {
    if (guestView === "splash") {
      return (
        <SplashScreen
          language={lang}
          onToggleLanguage={() =>
            handleUpdateSettings({
              ...settings,
              language: lang === "hi" ? "en" : "hi",
            })
          }
          onGetStarted={() => {
            setGuestAuthMode("signup");
            setGuestView("auth");
          }}
          onSignIn={() => {
            setGuestAuthMode("signin");
            setGuestView("auth");
          }}
        />
      );
    }

    return (
      <AuthModal
        open
        fullscreen
        initialMode={guestAuthMode}
        onBackToSplash={() => setGuestView("splash")}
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
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 shadow-2xl space-y-2.5">
            <div className="flex items-start gap-3">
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
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  playLoudChime();
                  speakReminder(activePopup.speakText, lang);
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900"
              >
                <Volume2 className="h-3 w-3" />
                {lang === "hi" ? "फिर सुनें" : "Replay"}
              </button>
              <button
                type="button"
                onClick={handleSnoozePopup}
                className="rounded-xl border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900"
              >
                {lang === "hi" ? "5m बाद याद दिलाएँ" : "Snooze 5m"}
              </button>
              <button
                type="button"
                onClick={() => setActivePopup(null)}
                className="rounded-xl bg-amber-600 px-3 py-1 text-[11px] font-semibold text-white"
              >
                {lang === "hi" ? "ठीक है" : "Got it"}
              </button>
            </div>
          </div>
        </div>
      )}

      {syncError && (
        <div className="mx-auto max-w-lg px-4 pt-3">
          <div className="flex items-center justify-between rounded-2xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-800">
            <span>{syncError}</span>
            <button
              type="button"
              onClick={() => setSyncError(null)}
              className="font-semibold underline ml-2"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {shareNotice && (
        <div className="mx-auto max-w-lg px-4 pt-3">
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-center text-xs font-medium text-emerald-800">
            {shareNotice}
          </div>
        </div>
      )}

      <div className="mx-auto max-w-lg px-4 pt-4 pb-28">
        {/* Top Header */}
        <header className="mb-5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-stone-200 bg-white text-stone-800 shadow-2xs hover:bg-stone-50"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <NityaLogo size={34} />
            <div className="min-w-0">
              <h1 className="text-lg font-bold tracking-tight text-stone-900 truncate">
                {t.appName}
              </h1>
              <p className="text-xs text-stone-500 truncate">{t.subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
              <Flame className="h-3.5 w-3.5 text-amber-600" />
              {streak} {t.stats.days}
            </span>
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
                <button
                  type="button"
                  onClick={() => setSevaOpen(true)}
                  className="rounded-full bg-white/25 px-3 py-1 text-[11px] font-semibold hover:bg-white/35 transition"
                >
                  {lang === "hi" ? "+ दान दर्ज करें" : "+ Log Seva"}
                </button>
              </div>
              <p className="mt-2 text-3xl font-bold tracking-tight">
                ₹{stats.totalPartnerFund.toLocaleString("en-IN")}
              </p>
              {stats.totalSevaPaid > 0 && (
                <p className="mt-1 text-[11px] text-amber-100">
                  {lang === "hi"
                    ? `अब तक कुल सेवा / दान किया: ₹${stats.totalSevaPaid.toLocaleString("en-IN")}`
                    : `Total Seva donated so far: ₹${stats.totalSevaPaid.toLocaleString("en-IN")}`}
                </p>
              )}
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
          <div className="space-y-5">
            {/* Date Picker + 3-Pillar Scoreboard (Discipline, Punctuality, Consistency) */}
            <div className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-amber-600" />
                  <span className="text-xs font-semibold text-stone-800">
                    {lang === "hi" ? "तारीख चुनें:" : "Schedule Date:"}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    value={activeScheduleDate}
                    onChange={(e) => setSelectedScheduleDate(e.target.value)}
                    className="rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-900"
                  />
                  {activeScheduleDate !== todayKey && (
                    <button
                      type="button"
                      onClick={() => setSelectedScheduleDate(todayKey)}
                      className="rounded-xl bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-900"
                    >
                      {lang === "hi" ? "आज" : "Today"}
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-2xl bg-amber-50 p-2.5 text-center">
                  <p className="text-[10px] font-medium text-amber-800">
                    {lang === "hi" ? "डिसिप्लिन" : "Discipline"}
                  </p>
                  <p className="mt-0.5 text-base font-bold text-amber-950">
                    {calculateDisciplineScore(activeDisciplineForDate)}%
                  </p>
                </div>
                <div className="rounded-2xl bg-emerald-50 p-2.5 text-center">
                  <p className="text-[10px] font-medium text-emerald-800">
                    {lang === "hi" ? "पंक्चुअलिटी" : "Punctuality"}
                  </p>
                  <p className="mt-0.5 text-base font-bold text-emerald-950">
                    {punctualityScore}%
                  </p>
                </div>
                <div className="rounded-2xl bg-indigo-50 p-2.5 text-center">
                  <p className="text-[10px] font-medium text-indigo-800">
                    {lang === "hi" ? "कंसिस्टेंसी" : "Consistency"}
                  </p>
                  <p className="mt-0.5 text-base font-bold text-indigo-950">
                    {streak} {t.stats.days}
                  </p>
                </div>
              </div>

              {/* Clean Sub-Tabs inside Discipline Page */}
              <div className="flex rounded-xl bg-stone-100 p-1">
                <button
                  type="button"
                  onClick={() => setDisciplineSection("schedule")}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                    disciplineSection === "schedule"
                      ? "bg-white text-amber-700 shadow-2xs"
                      : "text-stone-600"
                  }`}
                >
                  {lang === "hi" ? "मेरा शेड्यूल" : "Schedule"}
                </button>
                <button
                  type="button"
                  onClick={() => setDisciplineSection("rules")}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                    disciplineSection === "rules"
                      ? "bg-white text-amber-700 shadow-2xs"
                      : "text-stone-600"
                  }`}
                >
                  {lang === "hi" ? "दैनिक नियम" : "Daily Rules"}
                </button>
                <button
                  type="button"
                  onClick={() => setDisciplineSection("timer")}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                    disciplineSection === "timer"
                      ? "bg-white text-amber-700 shadow-2xs"
                      : "text-stone-600"
                  }`}
                >
                  {lang === "hi" ? "ध्यान टाइमर" : "Timer"}
                </button>
              </div>
            </div>

            {disciplineSection === "schedule" && (
              <SchedulePlanner
                reminders={scheduledReminders}
                selectedDate={activeScheduleDate}
                language={lang}
                onSave={handleSaveReminder}
                onSaveMany={handleSaveManyReminders}
                onDelete={handleDeleteReminder}
              />
            )}

            {disciplineSection === "rules" && (
              <DisciplineChecklist
                discipline={activeDisciplineForDate}
                language={lang}
                onChange={handleDisciplineChange}
              />
            )}

            {disciplineSection === "timer" && <FocusTimer language={lang} />}
          </div>
        )}

        {/* LEDGER TAB */}
        {activeTab === "ledger" && (
          <div className="space-y-4">
            <AnalyticsPanel
              transactions={transactions}
              disciplineMap={disciplineMap}
              language={lang}
              totalPartnerFund={stats.totalPartnerFund}
              totalSevaPaid={stats.totalSevaPaid}
            />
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

            <div className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-amber-600" />
                  <h2 className="text-sm font-semibold text-stone-900">
                    {lang === "hi" ? "दिनांक-वार हिसाब" : "Date-wise Ledger"}
                  </h2>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    value={activeLedgerDate}
                    onChange={(e) => {
                      setSelectedLedgerDate(e.target.value);
                      setShowAllLedgerDates(false);
                    }}
                    className="rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-900"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLedgerDate(todayKey);
                      setShowAllLedgerDates(false);
                    }}
                    className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold ${
                      !showAllLedgerDates && activeLedgerDate === todayKey
                        ? "bg-amber-600 text-white"
                        : "bg-stone-100 text-stone-700"
                    }`}
                  >
                    {lang === "hi" ? "आज" : "Today"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAllLedgerDates((v) => !v)}
                    className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold ${
                      showAllLedgerDates
                        ? "bg-stone-900 text-white"
                        : "bg-stone-100 text-stone-700"
                    }`}
                  >
                    {lang === "hi" ? "सभी" : "All"}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-2xl bg-stone-50 p-2.5 text-center text-xs">
                <div>
                  <span className="text-[10px] text-stone-500">
                    {t.stats.todayIncome}
                  </span>
                  <p className="font-bold text-emerald-700">
                    ₹{selectedDateIncome.toLocaleString("en-IN")}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-stone-500">
                    {t.stats.todayExpense}
                  </span>
                  <p className="font-bold text-rose-700">
                    ₹{selectedDateExpense.toLocaleString("en-IN")}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-stone-500">
                    {t.stats.netBalance}
                  </span>
                  <p className="font-bold text-stone-900">
                    ₹{(selectedDateIncome - selectedDateExpense).toLocaleString("en-IN")}
                  </p>
                </div>
              </div>

              {filteredTransactions.length === 0 ? (
                <p className="py-6 text-center text-xs text-stone-400">
                  {t.ledger.noTransactions}
                </p>
              ) : (
                filteredTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between rounded-2xl bg-stone-50 px-3 py-2.5"
                  >
                    <div>
                      <p className="text-xs font-semibold text-stone-800">
                        {tx.category}
                      </p>
                      <p className="text-[11px] text-stone-500">{tx.note}</p>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-stone-400">
                        <Clock className="h-2.5 w-2.5" />
                        {formatTxTimestamp(tx.createdAt)}
                      </p>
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
                            : tx.type === "seva"
                              ? "text-amber-700"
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

        {/* SHOPPING / MARKET LIST TAB */}
        {activeTab === "shopping" && (
          <ShoppingList
            items={shoppingItems}
            language={lang}
            onAddItems={handleAddShoppingItems}
            onToggleItem={handleToggleShoppingItem}
            onDeleteItem={handleDeleteShoppingItem}
            onClearBought={handleClearBoughtShopping}
          />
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

      {/* Floating Bottom-Right Share Button */}
      <button
        type="button"
        onClick={handleShareApp}
        aria-label="Share App"
        title={lang === "hi" ? "ऐप शेयर करें" : "Share App"}
        className="fixed bottom-20 right-4 z-30 flex items-center gap-1.5 rounded-full border border-stone-200 bg-white/95 px-3.5 py-2.5 text-xs font-semibold text-stone-800 shadow-lg backdrop-blur-xs transition hover:bg-stone-50 active:scale-95"
      >
        <Share2 className="h-4 w-4 text-amber-600" />
        <span>{lang === "hi" ? "शेयर" : "Share"}</span>
      </button>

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
            className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-medium ${
              activeTab === "discipline" ? "text-amber-700" : "text-stone-500"
            }`}
          >
            <CheckSquare className="h-5 w-5" />
            {t.tabs.discipline}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("shopping")}
            className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-medium ${
              activeTab === "shopping" ? "text-amber-700" : "text-stone-500"
            }`}
          >
            <ShoppingBag className="h-5 w-5" />
            {lang === "hi" ? "सामान" : "Market"}
          </button>

          <button
            type="button"
            onClick={() => setMicOpen(true)}
            aria-label="Voice Expense & Income"
            className="-mt-7 flex h-13 w-13 items-center justify-center rounded-full bg-amber-600 text-white shadow-lg ring-4 ring-[#FAF8F5] transition hover:bg-amber-700 active:scale-95"
          >
            <Mic className="h-6 w-6" />
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("ledger")}
            className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-medium ${
              activeTab === "ledger" ? "text-amber-700" : "text-stone-500"
            }`}
          >
            <Wallet className="h-5 w-5" />
            {t.tabs.ledger}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("reminders")}
            className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-medium ${
              activeTab === "reminders" ? "text-amber-700" : "text-stone-500"
            }`}
          >
            <Bell className="h-5 w-5" />
            {t.tabs.reminders}
          </button>
        </div>
      </nav>

      <MenuDrawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        language={lang}
        userEmail={userEmail}
        onToggleLanguage={() =>
          handleUpdateSettings({
            ...settings,
            language: lang === "hi" ? "en" : "hi",
          })
        }
        onOpenAccount={() => setAuthOpen(true)}
        onOpenReminders={() => setActiveTab("reminders")}
        onOpenTour={() => setOnboardingOpen(true)}
      />

      <VoiceMicModal
        open={micOpen}
        onClose={() => setMicOpen(false)}
        language={lang}
        partnerSharePercent={settings.partnerSharePercent}
        onSaveItems={handleSaveParsedItems}
      />

      <AuthModal
        open={authOpen}
        onClose={() => {
          setAuthOpen(false);
          setPasswordRecovery(false);
        }}
        language={lang}
        userEmail={userEmail}
        recoveryMode={passwordRecovery}
        onRecoveryComplete={() => {
          setPasswordRecovery(false);
          setAuthOpen(false);
        }}
      />

      <SevaPayoutModal
        open={sevaOpen}
        onClose={() => setSevaOpen(false)}
        language={lang}
        availableBalance={stats.totalPartnerFund}
        onSaveSeva={handleSaveSeva}
      />

      <OnboardingModal
        open={onboardingOpen}
        onClose={() => {
          setOnboardingOpen(false);
          localStorage.setItem(`ddt_onboarded_${getDeviceId()}`, "1");
        }}
        language={lang}
      />
    </div>
  );
}
