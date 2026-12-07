import { asc, eq, gte, inArray } from "drizzle-orm";
import { businessHours, holidays, services, staff, staffLeaves, staffServices } from "../db/schema.js";
import type { Database } from "../db/types.js";
import { currentOffers, getContent, listGallery } from "./content.js";
import { HttpError } from "./errors.js";
import type { ServiceInput, StaffInput, TimingsInput } from "./validation.js";

export function todayInSalon(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
}

const byName = [asc(services.categoryEn), asc(services.nameEn)];

export function listServices(db: Database) {
  return db.select().from(services).orderBy(...byName);
}

export async function createService(db: Database, input: ServiceInput) {
  const [row] = await db.insert(services).values(input).returning();
  return row!;
}

export async function updateService(db: Database, id: string, input: ServiceInput) {
  const [row] = await db.update(services).set(input).where(eq(services.id, id)).returning();
  if (!row) throw new HttpError(404, "Service not found");
  return row;
}

export async function listStaff(db: Database) {
  const people = await db.select().from(staff).orderBy(asc(staff.nameEn));
  const links = await db.select().from(staffServices);
  const leaves = await db.select().from(staffLeaves).orderBy(asc(staffLeaves.startDate));
  return people.map((person) => ({
    ...person,
    serviceIds: links.filter((l) => l.staffId === person.id).map((l) => l.serviceId),
    leaves: leaves.filter((l) => l.staffId === person.id)
      .map(({ startDate, endDate }) => ({ startDate, endDate })),
  }));
}

export async function saveStaff(db: Database, id: string | null, input: StaffInput): Promise<string> {
  const { serviceIds, leaves, ...details } = input;
  return db.transaction(async (tx) => {
    if (serviceIds.length > 0) {
      const found = await tx.select({ id: services.id }).from(services).where(inArray(services.id, serviceIds));
      if (found.length !== serviceIds.length) throw new HttpError(400, "Unknown service");
    }

    const [row] = id
      ? await tx.update(staff).set(details).where(eq(staff.id, id)).returning({ id: staff.id })
      : await tx.insert(staff).values(details).returning({ id: staff.id });
    if (!row) throw new HttpError(404, "Staff member not found");

    await tx.delete(staffServices).where(eq(staffServices.staffId, row.id));
    await tx.delete(staffLeaves).where(eq(staffLeaves.staffId, row.id));
    if (serviceIds.length > 0) {
      await tx.insert(staffServices).values(serviceIds.map((serviceId) => ({ staffId: row.id, serviceId })));
    }
    if (leaves.length > 0) {
      await tx.insert(staffLeaves).values(leaves.map((leave) => ({ ...leave, staffId: row.id })));
    }
    return row.id;
  });
}

const toClock = (value: string) => value.slice(0, 5);

export async function getHours(db: Database) {
  const rows = await db.select().from(businessHours).orderBy(asc(businessHours.weekday));
  return rows.map((r) => ({ ...r, opensAt: toClock(r.opensAt), closesAt: toClock(r.closesAt) }));
}

export function listHolidays(db: Database, from?: string) {
  return db.select().from(holidays)
    .where(from ? gte(holidays.date, from) : undefined)
    .orderBy(asc(holidays.date));
}

export async function saveTimings(db: Database, input: TimingsInput) {
  await db.transaction(async (tx) => {
    await tx.delete(businessHours);
    await tx.insert(businessHours).values(input.hours);
    await tx.delete(holidays);
    if (input.holidays.length > 0) await tx.insert(holidays).values(input.holidays);
  });
}

// Everything the public website may see. Hidden services are left out here.
export async function getSite(db: Database, now = new Date()) {
  const visible = await db.select({
    id: services.id,
    nameEn: services.nameEn,
    nameGu: services.nameGu,
    categoryEn: services.categoryEn,
    categoryGu: services.categoryGu,
    priceInr: services.priceInr,
    durationMin: services.durationMin,
    photoUrl: services.photoUrl,
  }).from(services).where(eq(services.active, true)).orderBy(...byName);

  // Only what booking needs: weekly off and leave stay private.
  const people = (await listStaff(db))
    .filter((p) => p.active)
    .map(({ id, nameEn, nameGu, photoUrl, serviceIds }) => ({ id, nameEn, nameGu, photoUrl, serviceIds }));

  return {
    services: visible,
    staff: people,
    hours: await getHours(db),
    holidays: await listHolidays(db, todayInSalon(now)),
    offers: await currentOffers(db, todayInSalon(now)),
    gallery: await listGallery(db),
    content: await getContent(db),
  };
}
