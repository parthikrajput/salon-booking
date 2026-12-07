import { Router } from "express";
import type { Database } from "../db/types.js";
import { createBooking, findSlots } from "../lib/booking.js";
import { cancelByToken, getByToken } from "../lib/bookings-view.js";
import { HttpError } from "../lib/errors.js";
import { limitPerAddress } from "../lib/rate-limit.js";
import { getSite } from "../lib/salon.js";
import { bookingInput, parse, slotQuery } from "../lib/validation.js";

export type PublicDeps = {
  db: Database | null;
  now: () => Date;
  bookingsPerHour: number;
};

export function publicRouter({ db, now, bookingsPerHour }: PublicDeps): Router {
  const router = Router();
  const database = () => {
    if (!db) throw new HttpError(503, "The database is not set up");
    return db;
  };

  router.get("/site", async (_req, res) => {
    res.json(await getSite(database(), now()));
  });

  router.get("/slots", async (req, res) => {
    const query = parse(slotQuery, req.query);
    res.json(await findSlots(database(), { ...query, channel: "online", now: now() }));
  });

  router.post("/bookings", limitPerAddress(bookingsPerHour, 60 * 60 * 1000), async (req, res) => {
    const booking = await createBooking(database(), parse(bookingInput, req.body), "online", now());
    res.status(201).json({ token: booking.token });
  });

  router.get("/bookings/:token", async (req, res) => {
    res.set("Cache-Control", "no-store");
    res.json(await getByToken(database(), String(req.params.token), now()));
  });

  router.post("/bookings/:token/cancel", async (req, res) => {
    await cancelByToken(database(), String(req.params.token), now());
    res.json({ ok: true });
  });

  return router;
}
