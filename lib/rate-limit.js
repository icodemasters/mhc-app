import "server-only";

import { headers } from "next/headers";

// Санах ойд суурилсан энгийн rate limiter (fixed window).
// Нэг серверийн процесст л хүчинтэй — serverless орчинд instance бүр
// тусдаа тоолно. Брут-форс болон спамыг багасгахад хангалттай; илүү хатуу
// хамгаалалт хэрэгтэй бол Redis/Upstash зэрэг дундын store руу шилжүүлнэ.

const buckets = globalThis.__mhcRateLimit ?? new Map();
globalThis.__mhcRateLimit = buckets;

const MAX_KEYS = 10_000;

async function clientIp() {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return h.get("x-real-ip") || "unknown";
}

// `name` бүрд IP тус бүрээр `windowMs` хугацаанд хамгийн ихдээ `limit`
// оролдлого зөвшөөрнө. Хэтэрсэн бол false буцаана.
export async function rateLimit(name, { limit, windowMs }) {
  const key = `${name}:${await clientIp()}`;
  const now = Date.now();

  // Санах ой хязгааргүй өсөхөөс сэргийлж хугацаа нь дууссан бичлэгийг цэвэрлэнэ.
  if (buckets.size > MAX_KEYS) {
    for (const [k, b] of buckets) {
      if (b.resetAt <= now) buckets.delete(k);
    }
  }

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}
