import express, { Router } from "express";
import { z } from "zod";
import type { Database } from "../db/types.js";
import { requireAdmin, type VerifyToken } from "../lib/auth.js";
import { bookingNeed, createBooking, findSlots, reschedule, setStatus } from "../lib/booking.js";
import * as view from "../lib/bookings-view.js";
import * as content from "../lib/content.js";
import { HttpError } from "../lib/errors.js";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, saveImage, type ImageStorage } from "../lib/images.js";
import * as salon from "../lib/salon.js";
import {
  adminSlotQuery, blockInput, bookingFilter, bookingInput, contentInput, offerInput, parse, rescheduleInput,
  serviceInput, staffInput, statusInput, timingsInput,
} from "../lib/validation.js";

export type AdminDeps = {
  verify: VerifyToken | null;
  db: Database | null;
  storage: ImageStorage | null;
  now: () => Date;
};

function idParam(value: unknown): string {
  const result = z.uuid().safeParse(value);
  if (!result.success) throw new HttpError(404, "Not found");
  return result.data;
}

export function adminRouter({ verify, db, storage, now }: AdminDeps): Router {
  const router = Router();
  // First, so nothing below is reachable without an admin session.
  router.use(requireAdmin(verify));

  router.get("/me", (_req, res) => {
    res.json({ email: res.locals.admin.email });
  });

  router.post("/uploads", express.raw({ type: IMAGE_TYPES, limit: MAX_IMAGE_BYTES }), async (req, res) => {
    if (!storage) throw new HttpError(503, "Image storage is not set up");
    res.status(201).json({ url: await saveImage(storage, req.body) });
  });

  const database = () => {
    if (!db) throw new HttpError(503, "The database is not set up");
    return db;
  };

  router.get("/services", async (_req, res) => {
    res.json(await salon.listServices(database()));
  });
  router.post("/services", async (req, res) => {
    res.status(201).json(await salon.createService(database(), parse(serviceInput, req.body)));
  });
  router.put("/services/:id", async (req, res) => {
    const id = idParam(req.params.id);
    res.json(await salon.updateService(database(), id, parse(serviceInput, req.body)));
  });

  router.get("/staff", async (_req, res) => {
    res.json(await salon.listStaff(database()));
  });
  router.post("/staff", async (req, res) => {
    res.status(201).json({ id: await salon.saveStaff(database(), null, parse(staffInput, req.body)) });
  });
  router.put("/staff/:id", async (req, res) => {
    const id = idParam(req.params.id);
    res.json({ id: await salon.saveStaff(database(), id, parse(staffInput, req.body)) });
  });

  router.get("/timings", async (_req, res) => {
    res.json({ hours: await salon.getHours(database()), holidays: await salon.listHolidays(database()) });
  });
  router.put("/timings", async (req, res) => {
    await salon.saveTimings(database(), parse(timingsInput, req.body));
    res.json({ ok: true });
  });

  router.get("/offers", async (_req, res) => {
    res.json(await content.listOffers(database()));
  });
  router.post("/offers", async (req, res) => {
    res.status(201).json(await content.createOffer(database(), parse(offerInput, req.body)));
  });
  router.put("/offers/:id", async (req, res) => {
    const id = idParam(req.params.id);
    res.json(await content.updateOffer(database(), id, parse(offerInput, req.body)));
  });

  router.get("/content", async (_req, res) => {
    res.json({ ...(await content.getContent(database())), gallery: await content.listGallery(database()) });
  });
  router.put("/content", async (req, res) => {
    await content.saveContent(database(), parse(contentInput, req.body));
    res.json({ ok: true });
  });

  router.get("/dashboard", async (_req, res) => {
    res.json(await view.dashboard(database(), now()));
  });

  router.get("/slots", async (req, res) => {
    const { bookingId, ...query } = parse(adminSlotQuery, req.query);
    const booking = bookingId
      ? { id: bookingId, need: (await bookingNeed(database(), bookingId)).need }
      : undefined;
    if (!booking && query.serviceIds.length === 0) throw new HttpError(400, "Choose at least one service");
    res.json(await findSlots(database(), { ...query, booking, channel: "admin", now: now() }));
  });

  router.get("/bookings", async (req, res) => {
    res.json(await view.listBookings(database(), parse(bookingFilter, req.query)));
  });
  router.post("/bookings", async (req, res) => {
    const booking = await createBooking(database(), parse(bookingInput, req.body), "admin", now());
    res.status(201).json({ id: booking.id });
  });
  router.put("/bookings/:id/status", async (req, res) => {
    const id = idParam(req.params.id);
    await setStatus(database(), id, parse(statusInput, req.body).status, now());
    res.json({ ok: true });
  });
  router.put("/bookings/:id/time", async (req, res) => {
    const id = idParam(req.params.id);
    await reschedule(database(), id, parse(rescheduleInput, req.body), now());
    res.json({ ok: true });
  });

  router.get("/blocked-numbers", async (_req, res) => {
    res.json(await view.listBlocked(database(), now()));
  });
  router.post("/blocked-numbers", async (req, res) => {
    const { phone, reason } = parse(blockInput, req.body);
    await view.blockNumber(database(), phone, reason);
    res.status(201).json({ phone });
  });
  router.delete("/blocked-numbers/:phone", async (req, res) => {
    await view.unblockNumber(database(), String(req.params.phone));
    res.json({ ok: true });
  });

  return router;
}
