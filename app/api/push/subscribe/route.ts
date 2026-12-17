import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      deviceId,
      subscription,
      morningTime = "07:00",
      afternoonTime = "14:00",
      nightTime = "21:30",
      timezone = "Asia/Kolkata",
      enabled = true,
    } = body;

    if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
      return NextResponse.json(
        { error: "Invalid push subscription payload" },
        { status: 400 }
      );
    }

    const supabase = getSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({
        ok: true,
        storedInSupabase: false,
        message: "Supabase not configured; subscription kept in browser.",
      });
    }

    const { error } = await supabase.from("push_subscriptions").upsert(
      {
        device_id: deviceId || "anonymous",
        endpoint: subscription.endpoint,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
        morning_time: morningTime,
        afternoon_time: afternoonTime,
        night_time: nightTime,
        timezone,
        enabled,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "endpoint" }
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, storedInSupabase: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save subscription" },
      { status: 500 }
    );
  }
}
