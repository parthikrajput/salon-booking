// Pure slot arithmetic. The salon runs on Asia/Kolkata, which has no daylight saving.
export const SLOT_STEP_MIN = 15;
const OFFSET = "+05:30";

export type Interval = { start: number; end: number };

export function instantAt(date: string, clock: string): Date {
  return new Date(`${date}T${clock}:00${OFFSET}`);
}

export function addDays(date: string, days: number): string {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

// 0 = Sunday
export const weekdayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

const minutes = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3, 5));
const toClock = (total: number) =>
  `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;

export function clockInSalon(instant: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(instant);
}

// Start times on the quarter hour that fit inside opening hours and avoid busy intervals.
export function freeStarts(options: {
  date: string;
  opensAt: string;
  closesAt: string;
  durationMin: number;
  busy: Interval[];
  notBefore: number;
}): string[] {
  const { date, opensAt, closesAt, durationMin, busy, notBefore } = options;
  const dayStart = instantAt(date, "00:00").getTime();
  const result: string[] = [];
  const first = Math.ceil(minutes(opensAt) / SLOT_STEP_MIN) * SLOT_STEP_MIN;

  for (let at = first; at + durationMin <= minutes(closesAt); at += SLOT_STEP_MIN) {
    const start = dayStart + at * 60_000;
    const end = start + durationMin * 60_000;
    if (start >= notBefore && !busy.some((b) => start < b.end && end > b.start)) result.push(toClock(at));
  }
  return result;
}
