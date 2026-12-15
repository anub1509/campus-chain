import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

interface CandidateProfile {
  id: string;
  full_name: string;
  branch: string;
  skills: string[];
}

interface MatchItem {
  userId: string;
  reason: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      taskId: string;
      posterId: string;
      posterName: string;
      title: string;
      details: string;
      offerType: string;
      offerDetail: string;
    };

    const apiKey = process.env.GEMINI_API_KEY;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!apiKey || !supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json(
        { error: "Missing server environment configuration." },
        { status: 500 }
      );
    }

    // Forward the caller's auth header so RLS policies authorize reading profiles & inserting notifications
    const authHeader = request.headers.get("authorization") ?? "";
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: candidates, error: fetchError } = await supabase
      .from("profiles")
      .select("id, full_name, branch, skills")
      .neq("id", body.posterId);

    if (fetchError) throw fetchError;
    if (!candidates || candidates.length === 0) {
      return NextResponse.json({ matchedCount: 0, matches: [] });
    }

    const prompt = `You are an AI peer-matching engine for DTU college students.
A student posted an assignment/skill-barter task:
- Title: "${body.title}"
- Details: "${body.details}"
- Offer: "${body.offerType} (${body.offerDetail})"

Here are the registered students on the platform:
${JSON.stringify(candidates as CandidateProfile[])}

Select up to 5 students whose skills or branch genuinely fit this task.
Return ONLY valid JSON:
{
  "matches": [
    { "userId": "<exact id from list>", "reason": "<short 10-word reason why they match>" }
  ]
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
      throw new Error(`Gemini API failed with status ${aiRes.status}`);
    }

    const aiJson = (await aiRes.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const raw = aiJson.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
    const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim()) as {
      matches?: MatchItem[];
    };

    const validIds = new Set(candidates.map((c) => c.id));
    const validMatches = (parsed.matches ?? []).filter((m) =>
      validIds.has(m.userId)
    );

    if (validMatches.length > 0) {
      const notificationsPayload = validMatches.map((m) => ({
        user_id: m.userId,
        type: "barter_match",
        title: `AI Skill Match: ${body.title}`,
        message: `${body.posterName} posted "${body.title}" (${body.offerDetail}). Match: ${m.reason}`,
        reference_id: body.taskId,
      }));

      const { error: notifyError } = await supabase
        .from("notifications")
        .insert(notificationsPayload);

      if (notifyError) throw notifyError;
    }

    return NextResponse.json({
      matchedCount: validMatches.length,
      matches: validMatches,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "AI matching failed." },
      { status: 500 }
    );
  }
}