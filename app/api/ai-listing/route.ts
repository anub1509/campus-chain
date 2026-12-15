import { NextResponse } from "next/server";
import type { ItemCategory, ItemCondition } from "@/app/types/marketplace";

const VALID_CATEGORIES: ItemCategory[] = [
  "Textbooks",
  "Electronics",
  "Engineering Gear",
  "Notes",
  "Hostel",
];

const VALID_CONDITIONS: ItemCondition[] = ["Mint", "Good", "Fair"];

interface AiListingPayload {
  name: string;
  category: ItemCategory;
  condition: ItemCondition;
  priceInr: number;
  priceAlgo: number;
  description: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { note?: string };
    const note = body.note?.trim();

    if (!note || note.length < 4) {
      return NextResponse.json(
        { error: "Enter a short item note first (at least 4 characters)." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is missing in .env.local." },
        { status: 500 }
      );
    }

    const prompt = `You are a campus marketplace assistant for DTU (Delhi Technological University) students in India.
Convert this rough student item note into a clean listing JSON object.
Student note: "${note}"

Return ONLY valid JSON with these exact keys:
- "name": concise product title (max 50 chars)
- "category": one of ${JSON.stringify(VALID_CATEGORIES)}
- "condition": one of ${JSON.stringify(VALID_CONDITIONS)}
- "priceInr": realistic second-hand student resale price in Indian Rupees (integer between 50 and 50000)
- "priceAlgo": approximate equivalent in ALGO assuming 1 ALGO = 30 INR (integer, minimum 2)
- "description": 1-2 crisp, helpful sentences for a college buyer (max 160 chars)`;

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      return NextResponse.json(
        { error: `AI service error (${response.status}): ${errText.slice(0, 140)}` },
        { status: 502 }
      );
    }

    const data = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const cleaned = rawText.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned) as Partial<AiListingPayload>;

    const category: ItemCategory = VALID_CATEGORIES.includes(
      parsed.category as ItemCategory
    )
      ? (parsed.category as ItemCategory)
      : "Engineering Gear";

    const condition: ItemCondition = VALID_CONDITIONS.includes(
      parsed.condition as ItemCondition
    )
      ? (parsed.condition as ItemCondition)
      : "Good";

    const priceInr = Math.max(50, Math.round(Number(parsed.priceInr) || 300));
    const priceAlgo = Math.max(
      2,
      Math.round(Number(parsed.priceAlgo) || priceInr / 30)
    );

    return NextResponse.json({
      name: (parsed.name || note).slice(0, 60),
      category,
      condition,
      priceInr,
      price: `${priceAlgo} ALGO`,
      description:
        parsed.description?.slice(0, 180) ||
        "Verified DTU student listing ready for campus pickup.",
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to generate AI listing.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}