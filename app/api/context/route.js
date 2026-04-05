import { Redis } from "@upstash/redis";

export async function POST(req) {
  try {
    const { context } = await req.json();
    const redis = Redis.fromEnv();
    await redis.set("vv-user-context", context, { ex: 86400 }); // expires in 24h
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 500 });
  }
}
