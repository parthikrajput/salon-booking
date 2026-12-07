import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { businessHours, services, staff, staffServices } from "./schema.js";

// Placeholder data so the site can be tried before the owner enters real details.
export async function insertSampleData<Q extends PgQueryResultHKT, S extends Record<string, unknown>>(
  db: PgDatabase<Q, S>,
): Promise<boolean> {
  return db.transaction(async (tx) => {
    const existing = await tx.select({ id: services.id }).from(services).limit(1);
    if (existing.length > 0) return false;

    const serviceRows = await tx.insert(services).values([
      { nameEn: "Haircut", nameGu: "હેરકટ", categoryEn: "Hair", categoryGu: "વાળ", priceInr: 200, durationMin: 30 },
      { nameEn: "Beard Trim", nameGu: "દાઢી ટ્રિમ", categoryEn: "Beard", categoryGu: "દાઢી", priceInr: 120, durationMin: 15 },
      { nameEn: "Hair Colour", nameGu: "હેર કલર", categoryEn: "Hair", categoryGu: "વાળ", priceInr: 800, durationMin: 60 },
    ]).returning({ id: services.id });

    const staffRows = await tx.insert(staff).values([
      { nameEn: "Staff One", nameGu: "સ્ટાફ ૧" },
      { nameEn: "Staff Two", nameGu: "સ્ટાફ ૨" },
    ]).returning({ id: staff.id });

    await tx.insert(staffServices).values(
      staffRows.flatMap((s) => serviceRows.map((v) => ({ staffId: s.id, serviceId: v.id }))),
    );

    await tx.insert(businessHours).values(
      Array.from({ length: 7 }, (_, weekday) => ({ weekday, opensAt: "09:00", closesAt: "21:00" })),
    ).onConflictDoNothing();

    return true;
  });
}
