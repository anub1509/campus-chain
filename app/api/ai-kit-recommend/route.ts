import { NextResponse } from "next/server";

interface CompactListing {
  id: string;
  name: string;
  category: string;
  condition: string;
  price_inr: number;
  price: string;
  description: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      query?: string;
      listings?: CompactListing[];
    };

    const query = body.query?.trim() ?? "";
    const listings = Array.isArray(body.listings) ? body.listings : [];

    if (query.length < 3) {
      return NextResponse.json(
        { error: "Describe what kit or semester items you need (at least 3 characters)." },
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

    const prompt = `You are a DTU campus shopping assistant.
A student asked for a kit: "${query}"

Here are the ONLY currently available live campus listings:
${JSON.stringify(listings)}

Select the listings from the array above that genuinely match the student's need and budget (if mentioned). Never invent IDs.
Also suggest 1 to 3 typical college essentials for that request that are NOT currently listed above.

Return ONLY valid JSON:
{
  "summary": "<1 crisp sentence summarizing the kit found>",
  "recommendedIds": ["<exact id from listings>"],
  "missingSuggestions": ["<missing essential 1>", "<missing essential 2>"]
}`;

    const aiRes = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" },
        }),
      }
    );

    if (!aiRes.ok) {
      throw new Error(`Gemini API failed (${aiRes.status})`);
    }

    const aiJson = (await aiRes.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const raw = aiJson.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
    const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim()) as {
      summary?: string;
      recommendedIds?: string[];
      missingSuggestions?: string[];
    };

    const validIds = new Set(listings.map((l) => l.id));
    const recommendedIds = (parsed.recommendedIds ?? []).filter((id) =>
      validIds.has(id)
    );

    return NextResponse.json({
      summary:
        parsed.summary ||
        (recommendedIds.length > 0
          ? `Found ${recommendedIds.length} matching item(s) for your kit.`
          : "No live listings match this exact kit right now."),
      recommendedIds,
      missingSuggestions: Array.isArray(parsed.missingSuggestions)
        ? parsed.missingSuggestions.slice(0, 3)
        : [],
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Kit recommendation failed." },
      { status: 500 }
    );
  }
}