import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const LIMIT = 5;
const WINDOW_MS = 60_000;

let upstash: Ratelimit | null = null;
function getUpstash(): Ratelimit | null {
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) return null;
  upstash ??= new Ratelimit({
    redis: Redis.fromEnv(),
    limiter: Ratelimit.slidingWindow(LIMIT, "60 s"),
    prefix: "gapfin:rl",
  });
  return upstash;
}

// In-memory fallback (single instance; local dev / tests).
const memory = new Map<string, number[]>();

function memoryLimit(key: string, now: number): boolean {
  const hits = (memory.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (hits.length >= LIMIT) {
    memory.set(key, hits);
    return false;
  }
  hits.push(now);
  memory.set(key, hits);
  return true;
}

/** Returns true when the request is allowed (≤ 5/min per IP per bucket, NFR-5). */
export async function rateLimit(bucket: string, ip: string): Promise<boolean> {
  if (process.env.RATE_LIMIT_DISABLED === "1") return true;
  const key = `${bucket}:${ip}`;
  const rl = getUpstash();
  if (!rl) return memoryLimit(key, Date.now());
  try {
    const { success } = await rl.limit(key);
    return success;
  } catch (err) {
    // 03 §5: allow-with-log if Redis is down.
    console.error(JSON.stringify({ level: "warn", event: "rate_limit_unavailable", reason: String(err) }));
    return true;
  }
}
