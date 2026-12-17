import { NextRequest, NextResponse } from "next/server";
import { ParsedVoiceItem } from "@/lib/types";

const INCOME_KEYWORDS = [
  "आए",
  "आया",
  "मिला",
  "मिले",
  "कमाई",
  "आमदनी",
  "क्लाइंट",
  "सैलरी",
  "income",
  "received",
  "earned",
  "salary",
  "client",
  "payment",
  "profit",
  "aaye",
  "aaya",
  "mila",
  "mile",
];

const CATEGORY_HINTS: { keywords: string[]; category: string }[] = [
  { keywords: ["petrol", "diesel", "fuel", "cab", "auto", "travel", "पेट्रोल", "डीजल", "यात्रा"], category: "Fuel / Travel" },
  { keywords: ["food", "lunch", "dinner", "chai", "coffee", "khana", "खाना", "चाय", "नाश्ता", "सब्जी"], category: "Food & Dining" },
  { keywords: ["client", "freelance", "project", "क्लाइंट", "प्रोजेक्ट"], category: "Client Income" },
  { keywords: ["salary", "सैलरी", "वेतन"], category: "Salary" },
  { keywords: ["rent", "bill", "electricity", "recharge", "किराया", "बिल", "रिचार्ज"], category: "Bills & Utilities" },
  { keywords: ["medicine", "doctor", "health", "दवाई", "डॉक्टर"], category: "Health" },
  { keywords: ["daan", "charity", "donation", "दान", "मंदिर", "सेवा"], category: "Charity / Seva" },
];

function inferCategory(clause: string, type: "income" | "expense"): string {
  const lower = clause.toLowerCase();
  for (const hint of CATEGORY_HINTS) {
    if (hint.keywords.some((kw) => lower.includes(kw))) {
      return hint.category;
    }
  }
  return type === "income" ? "Income" : "General Expense";
}

function fallbackParse(text: string): ParsedVoiceItem[] {
  const normalized = text.replace(/(\d),(\d)/g, "$1$2");
  const clauses = normalized
    .split(/(?:\band\b|\baur\b|और|,|;|\n)/i)
    .map((c) => c.trim())
    .filter(Boolean);

  const items: ParsedVoiceItem[] = [];

  for (const clause of clauses) {
    const numMatch = clause.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
    if (!numMatch) continue;

    const amount = Number(numMatch[1]);
    if (!Number.isFinite(amount) || amount <= 0) continue;

    const lower = clause.toLowerCase();
    const isIncome = INCOME_KEYWORDS.some((kw) => lower.includes(kw));
    const type: "income" | "expense" = isIncome ? "income" : "expense";

    items.push({
      type,
      amount,
      category: inferCategory(clause, type),
      note: clause,
    });
  }

  return items;
}

export async function POST(req: NextRequest) {
  try {
    const { text } = await req.json();
    if (!text || typeof text !== "string" || !text.trim()) {
      return NextResponse.json(
        { error: "Transcript text is required" },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      const items = fallbackParse(text);
      return NextResponse.json({
        items,
        source: "fallback",
      });
    }

    const prompt = `You are an accurate bilingual (Hindi, Hinglish, English) financial transaction parser.
Extract all income and expense transactions from the user's spoken/written text.
Return ONLY a valid JSON array of objects with this exact schema:
[{"type": "income" | "expense", "amount": number, "category": string, "note": string}]

Rules:
- "amount" must be a positive number (no commas or currency symbols).
- "category" should be concise in English (e.g. "Client Income", "Fuel / Travel", "Food & Dining", "Bills & Utilities", "Charity / Seva", "General Expense").
- "note" should be a clean short summary of the item from the user's input.
- If multiple transactions are mentioned in one sentence, return multiple objects in the array.

User text: ${JSON.stringify(text)}`;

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
      const items = fallbackParse(text);
      return NextResponse.json({ items, source: "fallback" });
    }

    const data = await response.json();
    const rawText =
      data?.candidates?.[0]?.content?.parts?.[0]?.text || "[]";

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = fallbackParse(text);
    }

    const array = Array.isArray(parsed) ? parsed : [parsed];
    const items: ParsedVoiceItem[] = array
      .filter(
        (item): item is ParsedVoiceItem =>
          Boolean(item) &&
          (item.type === "income" || item.type === "expense") &&
          Number(item.amount) > 0
      )
      .map((item) => ({
        type: item.type,
        amount: Number(item.amount),
        category: String(item.category || "General"),
        note: String(item.note || text).slice(0, 140),
      }));

    if (items.length === 0) {
      return NextResponse.json({
        items: fallbackParse(text),
        source: "fallback",
      });
    }

    return NextResponse.json({ items, source: "gemini" });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to parse voice input" },
      { status: 500 }
    );
  }
}
