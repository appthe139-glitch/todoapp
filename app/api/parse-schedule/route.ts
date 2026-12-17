import { NextRequest, NextResponse } from "next/server";

export interface ParsedScheduleItem {
  title: string;
  targetTime: string; // "HH:MM" 24-hour
  offsetsMinutes: number[];
}

function normalizeTime24(
  hourRaw: number,
  minuteRaw: number,
  context: string
): string {
  let hour = hourRaw;
  const minute = Math.max(0, Math.min(59, minuteRaw));
  const lower = context.toLowerCase();

  const isPM =
    /pm|दोपहर|शाम|रात|saam|raat|dopahar|evening|night|afternoon/.test(lower);
  const isAM = /am|सुबह|भोर|सवेरे|subah|morning/.test(lower);

  if (isPM && hour < 12) {
    hour += 12;
  } else if (isAM && hour === 12) {
    hour = 0;
  }

  hour = Math.max(0, Math.min(23, hour));
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function fallbackParseSchedule(
  text: string,
  defaultOffsets: number[]
): ParsedScheduleItem[] {
  const clauses = text
    .split(/(?:,|;|\n|\band\b|\baur\b|और)/i)
    .map((c) => c.trim())
    .filter(Boolean);

  const items: ParsedScheduleItem[] = [];
  let lastPeriodContext = "";

  for (const clause of clauses) {
    const timeMatch = clause.match(
      /(\d{1,2})(?::(\d{2}))?\s*(am|pm|बजे)?/i
    );
    if (!timeMatch) continue;

    const hour = Number(timeMatch[1]);
    const minute = timeMatch[2] ? Number(timeMatch[2]) : 0;
    if (hour > 23 || minute > 59) continue;

    if (/सुबह|दोपहर|शाम|रात|am|pm|morning|afternoon|evening|night/i.test(clause)) {
      lastPeriodContext = clause;
    }

    const targetTime = normalizeTime24(
      hour,
      minute,
      `${lastPeriodContext} ${clause}`
    );

    const cleanedTitle = clause
      .replace(
        /(?:सुबह|दोपहर|शाम|रात|morning|afternoon|evening|night|बजे|am|pm|मुझे|को|पर|हैं|है|करना|करनी|में)/gi,
        " "
      )
      .replace(/\d{1,2}(?::\d{2})?/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    items.push({
      title: cleanedTitle || clause.slice(0, 50),
      targetTime,
      offsetsMinutes: defaultOffsets,
    });
  }

  return items;
}

export async function POST(req: NextRequest) {
  try {
    const { text, defaultOffsets = [30, 15, 5, 2, 0] } = await req.json();
    if (!text || typeof text !== "string" || !text.trim()) {
      return NextResponse.json(
        { error: "Schedule text is required" },
        { status: 400 }
      );
    }

    const safeDefaultOffsets: number[] =
      Array.isArray(defaultOffsets) && defaultOffsets.length > 0
        ? defaultOffsets.map(Number)
        : [30, 15, 5, 2, 0];

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        items: fallbackParseSchedule(text, safeDefaultOffsets),
        source: "fallback",
      });
    }

    const prompt = `You are an accurate bilingual (Hindi, Hinglish, English) daily schedule & routine parser.
The user spoke or typed their entire daily schedule in one go. Extract every scheduled task and its exact 24-hour time.
Return ONLY a valid JSON array of objects with this exact schema:
[{"title": string, "targetTime": "HH:MM", "offsetsMinutes": number[]}]

Rules:
- "targetTime" MUST be 24-hour "HH:MM" (e.g. "03:30" for सुबह 3:30, "14:00" for दोपहर 2:00, "21:30" for रात 9:30).
- "title" should be a concise, clear action name in the user's language (e.g. "उठना", "ध्यान और योग", "नाश्ता", "मीटिंग", "हिसाब लिखना").
- For "offsetsMinutes": if the user specifies pre-reminder minutes for an item, use those; otherwise use ${JSON.stringify(
      safeDefaultOffsets
    )}.

User schedule text: ${JSON.stringify(text)}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.1,
          },
        }),
      }
    );

    if (!response.ok) {
      return NextResponse.json({
        items: fallbackParseSchedule(text, safeDefaultOffsets),
        source: "fallback",
      });
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "[]";

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = fallbackParseSchedule(text, safeDefaultOffsets);
    }

    const arr = Array.isArray(parsed) ? parsed : [parsed];
    const items: ParsedScheduleItem[] = arr
      .filter(
        (item): item is ParsedScheduleItem =>
          Boolean(item) &&
          typeof item.title === "string" &&
          item.title.trim().length > 0 &&
          typeof item.targetTime === "string" &&
          /^\d{2}:\d{2}$/.test(item.targetTime)
      )
      .map((item) => ({
        title: item.title.trim().slice(0, 80),
        targetTime: item.targetTime,
        offsetsMinutes:
          Array.isArray(item.offsetsMinutes) && item.offsetsMinutes.length > 0
            ? item.offsetsMinutes.map(Number)
            : safeDefaultOffsets,
      }));

    if (items.length === 0) {
      return NextResponse.json({
        items: fallbackParseSchedule(text, safeDefaultOffsets),
        source: "fallback",
      });
    }

    return NextResponse.json({ items, source: "gemini" });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to parse schedule",
      },
      { status: 500 }
    );
  }
}
