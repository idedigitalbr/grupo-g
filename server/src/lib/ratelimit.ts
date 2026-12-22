/* Limite de requisições em memória (janela fixa). Serve para 1 servidor; em várias réplicas, trocar por Redis. */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(id: string, limit: number, windowMs = 60_000, now = Date.now()): { ok: boolean; remaining: number; resetAt: number } {
  let b = buckets.get(id);
  if (!b || b.resetAt <= now) {
    b = { count: 0, resetAt: now + windowMs };
    buckets.set(id, b);
    if (buckets.size > 10_000) for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
  }
  b.count += 1;
  return { ok: b.count <= limit, remaining: Math.max(0, limit - b.count), resetAt: b.resetAt };
}

export function resetRateLimits(): void {
  buckets.clear();
}
