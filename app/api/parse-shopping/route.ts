import { NextRequest, NextResponse } from "next/server";

function fallbackParseShopping(text: string): string[] {
  const cleaned = text
    .replace(
      /(?:खत्म हो गया है|खत्म हो गई है|खत्म हो गए हैं|ले आना|लाना है|खरीदना है|चाहिए|please bring|buy|needed)/gi,
      " "
    )
    .trim();

  return cleaned
    .split(/(?:,|;|\n|\band\b|\baur\b|और|व)/i)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .slice(0, 25);
}

export async function POST(req: NextRequest) {
  try {
    const { text } = await req.json();
    if (!text || typeof text !== "string" || !text.trim()) {
      return NextResponse.json(
        { error: "Shopping text is required" },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        items: fallbackParseShopping(text),
        source: "fallback",
      });
    }

    const prompt = `You are a bilingual (Hindi, Hinglish, English) home shopping & grocery list extractor.
Extract every item to buy/bring home from the user's spoken/written text.
Return ONLY a valid JSON array of short item strings, keeping quantities if mentioned.
Example input: "अरे दूध खत्म हो गया है, 2 किलो चीनी और टमाटर ले आना"
Example output: ["दूध", "2 किलो चीनी", "टमाटर"]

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
      return NextResponse.json({
        items: fallbackParseShopping(text),
        source: "fallback",
      });
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "[]";

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = fallbackParseShopping(text);
    }

    const items = (Array.isArray(parsed) ? parsed : [])
      .filter((i): i is string => typeof i === "string" && i.trim().length > 0)
      .map((i) => i.trim().slice(0, 80));

    if (items.length === 0) {
      return NextResponse.json({
        items: fallbackParseShopping(text),
        source: "fallback",
      });
    }

    return NextResponse.json({ items, source: "gemini" });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to parse shopping items",
      },
      { status: 500 }
    );
  }
}
