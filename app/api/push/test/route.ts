import { NextRequest, NextResponse } from "next/server";
import { configureWebPush, webpush } from "@/lib/webpush";

export async function POST(req: NextRequest) {
  try {
    const { subscription, language = "hi" } = await req.json();

    if (!subscription?.endpoint) {
      return NextResponse.json(
        { error: "Missing push subscription" },
        { status: 400 }
      );
    }

    if (!configureWebPush()) {
      return NextResponse.json(
        {
          error:
            "VAPID keys are not configured. Set NEXT_PUBLIC_VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY.",
        },
        { status: 400 }
      );
    }

    const payload =
      language === "hi"
        ? {
            title: "Dharma & Discipline",
            body: "नोटिफिकेशन सफलतापूर्वक चालू हो गया है! सुबह, दोपहर और रात के रिमाइंडर अब काम करेंगे।",
            url: "/",
          }
        : {
            title: "Dharma & Discipline",
            body: "Push notifications are active! Morning, afternoon & night reminders are ready.",
            url: "/",
          };

    await webpush.sendNotification(subscription, JSON.stringify(payload));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Push test failed" },
      { status: 500 }
    );
  }
}
