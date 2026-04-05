import { Redis } from "@upstash/redis";
import webpush from "web-push";

// Fallback messages by time slot
const TEMPLATES = {
  evening_start: [
    "6pm in Toronto. Your desk is waiting. Open Vite Vite 🇫🇷",
    "Work's done. Now the real work begins. Ouvrez l'application.",
    "Your French won't learn itself. 6pm. Let's go.",
  ],
  evening_late: [
    "9pm check-in — have you studied tonight? Don't make me ask twice.",
    "The gap between CLB 1 and CLB 5 closes one session at a time. Allez.",
    "Still awake? Perfect. 20 minutes of French before bed. That's all.",
  ],
  weekend_noon: [
    "Weekend! You have the whole afternoon. Do NOT waste it. Vite Vite is ready.",
    "Noon on Saturday — prime study time. Your competition is already studying.",
    "8 hours of free time today. Even 3 of them in French changes everything.",
  ],
  weekend_eve: [
    "Weekend evening — how much French did you do today? Be honest.",
    "Sunday evening. The week starts tomorrow. Finish strong. Open Vite Vite.",
    "One last session before the week hits. You'll be glad you did it.",
  ],
};

export async function GET(req) {
  // Vercel automatically passes CRON_SECRET in the Authorization header
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const slot = new URL(req.url).searchParams.get("slot") || "evening_start";

  // Set VAPID details here (inside handler, not at module level) so env vars are available
  webpush.setVapidDetails(
    `mailto:${process.env.VAPID_EMAIL}`,
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );

  try {
    const redis = Redis.fromEnv();
    const [subStr, userContext] = await Promise.all([
      redis.get("vv-push-subscription"),
      redis.get("vv-user-context"),
    ]);

    if (!subStr) return Response.json({ ok: true, msg: "No subscriber yet" });

    // Generate AI-personalised message if there's user context, else use template
    let body;
    if (userContext) {
      const aiRes = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: "claude-haiku-4-5-20251001",
          max_tokens: 60,
          system: `You are Vite Vite, an intense French coach. Write ONE short push notification message (max 12 words) for a student who has this context: "${userContext}". Time slot: ${slot}. Be direct, slightly dramatic, motivating. No quotes. No emoji except 🇫🇷 at end if appropriate.`,
          messages: [{ role: "user", content: "Write the notification now." }],
        }),
      });
      const aiData = await aiRes.json();
      body = aiData.content?.[0]?.text?.trim() || pick(TEMPLATES[slot]);
    } else {
      body = pick(TEMPLATES[slot] || TEMPLATES.evening_start);
    }

    const sub = JSON.parse(subStr);
    await webpush.sendNotification(
      sub,
      JSON.stringify({ title: "Vite Vite 🇫🇷", body, icon: "/icon-192.png", url: "/" })
    );

    return Response.json({ ok: true, body });
  } catch (err) {
    return Response.json({ ok: false, error: err.message }, { status: 500 });
  }
}

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
