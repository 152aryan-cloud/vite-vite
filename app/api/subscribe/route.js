import { Redis } from "@upstash/redis";

export async function POST(req) {
  try {
    const subscription = await req.json();
    const redis = Redis.fromEnv();
    await redis.set("vv-push-subscription", JSON.stringify(subscription));
    return Response.json({ ok: true });
  } catch (err) {
    return Response.json({ ok: false, error: err.message }, { status: 500 });
  }
}
