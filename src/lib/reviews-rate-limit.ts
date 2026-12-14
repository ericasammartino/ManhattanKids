/**
 * Best-effort in-memory rate limit for review POSTs.
 * Limits are per process (fine for a single app instance).
 */

type Bucket = {
  timestamps: number[];
};

const buckets = new Map<string, Bucket>();

const WINDOW_MS = 60 * 60 * 1000; // 1 hour
const MAX_PER_WINDOW = 5;

function prune(bucket: Bucket, now: number): void {
  bucket.timestamps = bucket.timestamps.filter((t) => now - t < WINDOW_MS);
}

/** Client key from request (IP when available, else a shared fallback). */
export function reviewClientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return `ip:${first}`;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return `ip:${realIp}`;
  return "ip:unknown";
}

export type ReviewRateLimitResult =
  | { ok: true; remaining: number }
  | { ok: false; retryAfterSeconds: number };

/** Allow at most MAX_PER_WINDOW review creates per client key per hour. */
export function consumeReviewPostSlot(clientKey: string): ReviewRateLimitResult {
  const now = Date.now();
  let bucket = buckets.get(clientKey);
  if (!bucket) {
    bucket = { timestamps: [] };
    buckets.set(clientKey, bucket);
  }
  prune(bucket, now);

  if (bucket.timestamps.length >= MAX_PER_WINDOW) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + WINDOW_MS - now) / 1000),
    );
    return { ok: false, retryAfterSeconds };
  }

  bucket.timestamps.push(now);
  return { ok: true, remaining: MAX_PER_WINDOW - bucket.timestamps.length };
}
