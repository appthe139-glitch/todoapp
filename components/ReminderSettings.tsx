"use client";

import { useState } from "react";
import { Bell, BellRing, Check, Smartphone, Percent } from "lucide-react";
import { COPY } from "@/lib/i18n";
import { getDeviceId } from "@/lib/storage";
import { AppSettings, Language } from "@/lib/types";

interface ReminderSettingsProps {
  settings: AppSettings;
  language: Language;
  onUpdateSettings: (next: AppSettings) => Promise<void>;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function ReminderSettings({
  settings,
  language,
  onUpdateSettings,
}: ReminderSettingsProps) {
  const t = COPY[language].reminders;
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleEnablePush = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      if (typeof window === "undefined" || !("Notification" in window)) {
        setStatusMsg("Notifications are not supported in this browser.");
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatusMsg(t.pushBlocked);
        return;
      }

      const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (vapidKey && "serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.ready;
        const subscription = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidKey) as BufferSource,
        });

        await fetch("/api/push/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            deviceId: getDeviceId(),
            subscription,
            morningTime: settings.morningTime,
            afternoonTime: settings.afternoonTime,
            nightTime: settings.nightTime,
            timezone: settings.timezone,
            enabled: true,
          }),
        });
      }

      await onUpdateSettings({ ...settings, notificationsEnabled: true });
      setStatusMsg(t.pushEnabled);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Failed to enable push");
    } finally {
      setBusy(false);
    }
  };

  const handleTestNotification = async () => {
    setStatusMsg(null);
    if (typeof window === "undefined" || !("Notification" in window)) return;

    if (Notification.permission !== "granted") {
      await handleEnablePush();
      return;
    }

    const bodyText =
      language === "hi"
        ? "नमस्ते! आपका Dharma & Discipline रिमाइंडर काम कर रहा है।"
        : "Namaste! Your Dharma & Discipline reminder is working.";

    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub && process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY) {
        const res = await fetch("/api/push/test", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subscription: sub, language }),
        });
        if (res.ok) {
          setStatusMsg(
            language === "hi" ? "पुश नोटिफिकेशन भेजा गया!" : "Web Push sent!"
          );
          return;
        }
      }
      await reg.showNotification("Dharma & Discipline", {
        body: bodyText,
        icon: "/icon-192.svg",
      });
    } else {
      new Notification("Dharma & Discipline", { body: bodyText });
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-2 mb-3">
          <Bell className="h-5 w-5 text-amber-600" />
          <h2 className="text-base font-semibold text-stone-900">{t.title}</h2>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={handleEnablePush}
            disabled={busy}
            className={`flex-1 flex items-center justify-center gap-2 rounded-2xl py-2.5 px-4 text-sm font-semibold transition ${
              settings.notificationsEnabled
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : "bg-amber-600 text-white hover:bg-amber-700"
            }`}
          >
            {settings.notificationsEnabled ? (
              <>
                <Check className="h-4 w-4" />
                {t.pushEnabled}
              </>
            ) : (
              <>
                <BellRing className="h-4 w-4" />
                {t.enablePush}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleTestNotification}
            className="rounded-2xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-100"
          >
            {t.testNotification}
          </button>
        </div>

        {statusMsg && (
          <p className="mt-2.5 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {statusMsg}
          </p>
        )}

        {/* Custom Reminder Times */}
        <div className="mt-4 space-y-3">
          <label className="flex items-center justify-between gap-3 rounded-2xl bg-stone-50 p-3">
            <span className="text-sm text-stone-700">{t.morningLabel}</span>
            <input
              type="time"
              value={settings.morningTime}
              onChange={(e) =>
                onUpdateSettings({ ...settings, morningTime: e.target.value })
              }
              className="rounded-xl border border-stone-200 bg-white px-2.5 py-1 text-sm font-medium text-stone-900"
            />
          </label>

          <label className="flex items-center justify-between gap-3 rounded-2xl bg-stone-50 p-3">
            <span className="text-sm text-stone-700">{t.afternoonLabel}</span>
            <input
              type="time"
              value={settings.afternoonTime}
              onChange={(e) =>
                onUpdateSettings({ ...settings, afternoonTime: e.target.value })
              }
              className="rounded-xl border border-stone-200 bg-white px-2.5 py-1 text-sm font-medium text-stone-900"
            />
          </label>

          <label className="flex items-center justify-between gap-3 rounded-2xl bg-stone-50 p-3">
            <span className="text-sm text-stone-700">{t.nightLabel}</span>
            <input
              type="time"
              value={settings.nightTime}
              onChange={(e) =>
                onUpdateSettings({ ...settings, nightTime: e.target.value })
              }
              className="rounded-xl border border-stone-200 bg-white px-2.5 py-1 text-sm font-medium text-stone-900"
            />
          </label>
        </div>
      </div>

      {/* Partner Share % */}
      <div className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Percent className="h-4 w-4 text-amber-600" />
            <span className="text-sm font-semibold text-stone-900">
              {t.partnerShareLabel}
            </span>
          </div>
          <input
            type="number"
            min={0}
            max={100}
            value={settings.partnerSharePercent}
            onChange={(e) =>
              onUpdateSettings({
                ...settings,
                partnerSharePercent: Math.max(
                  0,
                  Math.min(100, Number(e.target.value) || 0)
                ),
              })
            }
            className="w-20 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-right text-sm font-bold text-stone-900"
          />
        </div>
      </div>

      {/* PWA Install Card */}
      <div className="rounded-3xl border border-amber-200/80 bg-amber-50/70 p-4">
        <div className="flex items-center gap-2 mb-1">
          <Smartphone className="h-4 w-4 text-amber-700" />
          <h3 className="text-sm font-semibold text-amber-950">{t.installTitle}</h3>
        </div>
        <p className="text-xs leading-relaxed text-amber-900/80">{t.installDesc}</p>
      </div>
    </div>
  );
}
