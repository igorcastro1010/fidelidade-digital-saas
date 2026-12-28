interface Bucket {
  count: number;
  resetAt: number;
}

const globalForRate = globalThis as unknown as { __selooRateBuckets?: Map<string, Bucket> };
const buckets = (globalForRate.__selooRateBuckets ??= new Map<string, Bucket>());

export function checkRateLimit(
  key: string,
  limit = 20,
  windowMs = 60_000,
): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || now >= current.resetAt) {
    const next: Bucket = { count: 1, resetAt: now + windowMs };
    buckets.set(key, next);
    return { allowed: true, remaining: limit - 1, resetAt: next.resetAt };
  }
  if (current.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: current.resetAt };
  }
  current.count += 1;
  return { allowed: true, remaining: limit - current.count, resetAt: current.resetAt };
}
