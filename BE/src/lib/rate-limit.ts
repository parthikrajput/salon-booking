import type { RequestHandler } from "express";

// In memory: enough for one backend process. Counts reset when it restarts.
export function limitPerAddress(max: number, windowMs: number): RequestHandler {
  const hits = new Map<string, number[]>();
  return (req, res, next) => {
    const now = Date.now();
    if (hits.size > 5000) {
      for (const [address, times] of hits) if (now - times.at(-1)! >= windowMs) hits.delete(address);
    }
    const address = req.ip ?? "unknown";
    const recent = (hits.get(address) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      res.status(429).json({ error: "Too many attempts. Please try again later.", code: "rate" });
      return;
    }
    hits.set(address, [...recent, now]);
    next();
  };
}
