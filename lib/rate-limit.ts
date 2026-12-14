import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { hashIp } from "@/lib/booking/tokens";
import { prisma } from "@/lib/db";

const LIMIT = 5;
const WINDOW_MS = 60_000;
/** Hits older than this are swept on each call so the table stays tiny. */
const SWEEP_AFTER_MS = 10 * WINDOW_MS;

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

/**
 * Sliding window in Postgres (`RateLimitHit`). Unlike an in-memory counter it holds across
 * serverless instances. Only a hash of the IP is stored.
 */
async function dbLimit(bucket: string, ip: string, now: Date): Promise<boolean> {
  const keyHash = hashIp(ip);
  const [recent] = await prisma.$transaction([
    prisma.rateLimitHit.count({ where: { bucket, keyHash, createdAt: { gt: new Date(now.getTime() - WINDOW_MS) } } }),
    prisma.rateLimitHit.deleteMany({ where: { createdAt: { lt: new Date(now.getTime() - SWEEP_AFTER_MS) } } }),
  ]);
  if (recent >= LIMIT) return false;
  await prisma.rateLimitHit.create({ data: { bucket, keyHash, createdAt: now } });
  return true;
}

/** Returns true when the request is allowed (≤ 5/min per IP per bucket, NFR-5). */
export async function rateLimit(bucket: string, ip: string): Promise<boolean> {
  if (process.env.RATE_LIMIT_DISABLED === "1") return true;
  try {
    const rl = getUpstash();
    if (rl) return (await rl.limit(`${bucket}:${ip}`)).success;
    return await dbLimit(bucket, ip, new Date());
  } catch (err) {
    // 03 §5: allow-with-log if the store is down.
    console.error(JSON.stringify({ level: "warn", event: "rate_limit_unavailable", reason: String(err) }));
    return true;
  }
}
