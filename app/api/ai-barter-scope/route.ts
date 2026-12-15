import { NextResponse } from "next/server";

interface ScopeResponse {
  fairnessRating: "Fair" | "Underpriced" | "Generous" | "Needs Clarity";
  feedback: string;
  suggestedOffer: string;
  milestones: string[];
  refinedDetails: string;
}

const VALID_RATINGS = ["Fair", "Underpriced", "Generous", "Needs Clarity"] as const;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      title?: string;
      details?: string;
      offerType?: string;
      offerDetail?: string;
      deadline?: string;
    };

    const title = body.title?.trim() ?? "";
    const details = body.details?.trim() ?? "";
    const offerType = body.offerType || "Skill Barter";
    const offerDetail = body.offerDetail?.trim() ?? "";
    const deadline = body.deadline?.trim() || "Flexible";

    if (title.length < 3 || details.length < 5) {
      return NextResponse.json(
        { error: "Enter a task title and short description before running the AI Scope Check." },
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

    const prompt = `You are a peer-task scoper for DTU (Delhi Technological University) engineering students in India.
Review this student assignment help / skill-barter post:
- Title: "${title}"
- Details: "${details}"
- Offer Type: "${offerType}"
- Current Offer: "${offerDetail || "Not specified yet"}"
- Deadline: "${deadline}"

Evaluate if the scope is clear and if the offer is fair for campus student effort (note: 1 ALGO ≈ ₹30).
Return ONLY valid JSON with these exact keys:
- "fairnessRating": one of "Fair", "Underpriced", "Generous", or "Needs Clarity"
- "feedback": 1 crisp sentence explaining the rating (max 140 chars)
- "suggestedOffer": concrete fair offer matching the chosen Offer Type (e.g. "₹350 / 12 ALGO" for Paid Bounty, or "2 hrs Python/DSA debugging" for Skill Barter)
- "milestones": array of 2 to 3 short, concrete deliverables/checkpoints (each max 70 chars)
- "refinedDetails": clean 2-3 line task description combining the student's intent with clear deliverables (max 240 chars)`;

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
    const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim()) as Partial<ScopeResponse>;

    const fairnessRating = VALID_RATINGS.includes(
      parsed.fairnessRating as (typeof VALID_RATINGS)[number]
    )
      ? (parsed.fairnessRating as ScopeResponse["fairnessRating"])
      : "Fair";

    return NextResponse.json({
      fairnessRating,
      feedback: parsed.feedback || "Scope looks reasonable for a peer swap.",
      suggestedOffer: parsed.suggestedOffer || offerDetail || "₹300 / 10 ALGO",
      milestones: Array.isArray(parsed.milestones)
        ? parsed.milestones.slice(0, 3)
        : [],
      refinedDetails: parsed.refinedDetails || details,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "AI scope check failed." },
      { status: 500 }
    );
  }
}