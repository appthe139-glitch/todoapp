import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase";
import { configureWebPush, webpush } from "@/lib/webpush";

type SlotType = "morning" | "afternoon" | "night";

const SLOT_MESSAGES: Record<SlotType, { title: string; body: string }> = {
  morning: {
    title: "सुप्रभात! Morning Planning (7 AM)",
    body: "30-मिनट प्लानिंग, विज़ुअलाइज़ेशन और आज के Top 3 काम तय करें।",
  },
  afternoon: {
    title: "दोपहर का संकल्प (Giving & Positivity)",
    body: "आज 5 लोगों की सच्ची सराहना करें और ज़ीरो-गॉसिप स्ट्रीक बनाए रखें।",
  },
  night: {
    title: "रात्रि समीक्षा (Night Review & Hisab)",
    body: "आज के आय-व्यय, भगवान का हिस्सा और कल का To-Do अपडेट करें।",
  },
};

function getMinutesInTimezone(timezone: string): { dateStr: string; minutes: number } {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone || "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value || "00";
  const dateStr = `${get("year")}-${get("month")}-${get("day")}`;
  const hour = Number(get("hour")) % 24;
  const minute = Number(get("minute"));
  return { dateStr, minutes: hour * 60 + minute };
}

function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = (hhmm || "07:00").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function isWithinWindow(
  currentMinutes: number,
  targetMinutes: number,
  windowSize = 15
): boolean {
  const diff = currentMinutes - targetMinutes;
  return diff >= 0 && diff < windowSize;
}

function formatReminderMessage(title: string, targetTime: string, offsetMinutes: number) {
  if (offsetMinutes === 0) {
    return {
      title: `🔔 अभी का काम (${targetTime}): ${title}`,
      body: `समय हो गया है! अभी "${title}" शुरू करें।`,
    };
  }
  return {
    title: `⏰ ${offsetMinutes} मिनट बाकी — ${title} (${targetTime})`,
    body: `${targetTime} बजे "${title}" करना है। ${offsetMinutes} मिनट में तैयार हो जाएँ।`,
  };
}

async function handleReminders(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = req.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({
      ok: true,
      sent: 0,
      message: "Supabase not configured; skipping cron.",
    });
  }

  if (!configureWebPush()) {
    return NextResponse.json(
      { error: "VAPID keys not configured" },
      { status: 500 }
    );
  }

  const { data: subs, error } = await supabase
    .from("push_subscriptions")
    .select("*")
    .eq("enabled", true);

  if (error || !subs) {
    return NextResponse.json(
      { error: error?.message || "Failed to load subscriptions" },
      { status: 500 }
    );
  }

  const { data: customReminders } = await supabase
    .from("scheduled_reminders")
    .select("*")
    .eq("enabled", true);

  const remindersByDevice = new Map<string, typeof customReminders>();
  for (const r of customReminders || []) {
    const list = remindersByDevice.get(r.device_id) || [];
    list.push(r);
    remindersByDevice.set(r.device_id, list);
  }

  let sentCount = 0;

  for (const sub of subs) {
    const { dateStr, minutes } = getMinutesInTimezone(sub.timezone);

    const slots: { type: SlotType; target: string }[] = [
      { type: "morning", target: sub.morning_time },
      { type: "afternoon", target: sub.afternoon_time },
      { type: "night", target: sub.night_time },
    ];

    for (const slot of slots) {
      const slotKey = `${dateStr}:${slot.type}`;
      if (sub.last_sent_slot === slotKey) continue;

      const targetMinutes = parseTimeToMinutes(slot.target);
      if (!isWithinWindow(minutes, targetMinutes, 15)) continue;

      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          JSON.stringify({
            ...SLOT_MESSAGES[slot.type],
            tag: `slot-${slot.type}`,
            url: "/",
          })
        );

        await supabase
          .from("push_subscriptions")
          .update({ last_sent_slot: slotKey, updated_at: new Date().toISOString() })
          .eq("id", sub.id);

        sentCount += 1;
      } catch (err: unknown) {
        const statusCode =
          typeof err === "object" && err !== null && "statusCode" in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          await supabase.from("push_subscriptions").delete().eq("id", sub.id);
        }
      }
    }

    // Check custom scheduled reminders for this device
    const deviceReminders = remindersByDevice.get(sub.device_id) || [];
    for (const rem of deviceReminders) {
      if (rem.schedule_date && rem.schedule_date !== dateStr) continue;
      const targetMinutes = parseTimeToMinutes(rem.target_time);
      const offsets: number[] = Array.isArray(rem.offsets_minutes)
        ? rem.offsets_minutes.map(Number)
        : [0];

      for (const offset of offsets) {
        const triggerMinutes = (targetMinutes - offset + 1440) % 1440;
        if (!isWithinWindow(minutes, triggerMinutes, 2)) continue;

        const sentKey = `${dateStr}:${rem.target_time}:${offset}`;
        if (rem.last_sent_key === sentKey) continue;

        const msg = formatReminderMessage(rem.title, rem.target_time, offset);
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            JSON.stringify({
              ...msg,
              tag: `rem-${rem.id}-${offset}`,
              url: "/",
            })
          );

          await supabase
            .from("scheduled_reminders")
            .update({ last_sent_key: sentKey })
            .eq("id", rem.id);

          sentCount += 1;
        } catch (err: unknown) {
          const statusCode =
            typeof err === "object" && err !== null && "statusCode" in err
              ? Number((err as { statusCode?: number }).statusCode)
              : 0;
          if (statusCode === 404 || statusCode === 410) {
            await supabase.from("push_subscriptions").delete().eq("id", sub.id);
          }
        }
      }
    }
  }

  return NextResponse.json({ ok: true, checked: subs.length, sent: sentCount });
}

export async function GET(req: NextRequest) {
  return handleReminders(req);
}

export async function POST(req: NextRequest) {
  return handleReminders(req);
}
