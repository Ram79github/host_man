type RateLimitEntry = {
  count: number;
  resetAt: number;
};

type RateLimitState = typeof globalThis & {
  aiRateLimitEntries?: Map<string, RateLimitEntry>;
};

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 10;
const MAX_TRACKED_USERS = 10_000;
const globalState = globalThis as RateLimitState;
const entries = (globalState.aiRateLimitEntries ??= new Map());

export function consumeAiRateLimit(userId: string, now = Date.now()) {
  let entry = entries.get(userId);

  if (!entry || entry.resetAt <= now) {
    if (!entry && entries.size >= MAX_TRACKED_USERS) {
      for (const [key, value] of entries) {
        if (value.resetAt <= now) entries.delete(key);
      }
      if (entries.size >= MAX_TRACKED_USERS) {
        return { allowed: false, retryAfterSeconds: Math.ceil(WINDOW_MS / 1000) };
      }
    }

    entry = { count: 0, resetAt: now + WINDOW_MS };
    entries.set(userId, entry);
  }

  if (entry.count >= MAX_REQUESTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }

  entry.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}
