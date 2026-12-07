import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";
import { HttpError } from "./lib/errors.js";
import { adminRouter, type AdminDeps } from "./routes/admin.js";
import { publicRouter, type PublicDeps } from "./routes/public.js";

export type AppOptions = Partial<AdminDeps> & Partial<PublicDeps> & {
  feOrigin: string;
  // Number of reverse proxies in front, so the visitor's real address is seen.
  trustProxy?: number;
};

// A failed query's message lists its values, which can be customer names and numbers.
function logError(err: { query?: string; cause?: unknown }) {
  if (err.query) console.error("Database error:", (err.cause as Error | undefined)?.message, "\nQuery:", err.query);
  else console.error(err);
}

export function createApp({
  feOrigin, verify = null, db = null, storage = null,
  now = () => new Date(), bookingsPerHour = 10, trustProxy = 0,
}: AppOptions) {
  const app = express();
  app.set("trust proxy", trustProxy);
  app.use(helmet());
  app.use(cors({ origin: [feOrigin] }));
  // Postgres cannot store the zero character, so it never gets that far.
  app.use((req, _res, next) => {
    next(req.url.includes("%00") ? new HttpError(400, "Invalid request") : undefined);
  });
  app.use(express.json({
    limit: "100kb",
    reviver: (_key, value) => (typeof value === "string" ? value.replaceAll("\0", "") : value),
  }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });
  app.use("/api/admin", adminRouter({ verify, db, storage, now }));
  app.use("/api", publicRouter({ db, now, bookingsPerHour }));

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof HttpError) {
      res.status(err.status).json({ error: err.message, code: err.code });
      return;
    }
    if (err.type === "entity.too.large") {
      res.status(413).json({ error: "The file is too large (5 MB at most)" });
      return;
    }
    const status = typeof err.status === "number" && err.status < 500 ? err.status : 500;
    if (status === 500) logError(err);
    res.status(status).json({ error: status === 500 ? "Something went wrong" : "Invalid request" });
  };
  app.use(onError);

  return app;
}
