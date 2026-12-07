import { describe, expect, it } from "vitest";
import { dayPart, formatTime, groupByCategory, ownText, pick, weekdayName, weekdayOf } from "../src/lib/format";

describe("display helpers", () => {
  it("falls back to English when Gujarati is empty", () => {
    expect(pick("gu", "Haircut", null)).toBe("Haircut");
    expect(pick("gu", "Haircut", "હેરકટ")).toBe("હેરકટ");
    expect(pick("en", "Haircut", "હેરકટ")).toBe("Haircut");
  });

  it("names weekdays from Sunday = 0", () => {
    expect(weekdayName("en", 0)).toBe("Sunday");
    expect(weekdayName("en", 6)).toBe("Saturday");
  });

  it("shows the salon's clock time without shifting time zones", () => {
    expect(formatTime("en", "09:00")).toMatch(/^9:00\sam$/i);
    expect(formatTime("en", "21:30")).toMatch(/^9:30\spm$/i);
  });

  it("groups services by category", () => {
    const groups = groupByCategory([{ categoryEn: "Hair" }, { categoryEn: "Beard" }, { categoryEn: "Hair" }]);
    expect(groups.map(([name, items]) => [name, items.length])).toEqual([["Hair", 2], ["Beard", 1]]);
  });
});

describe("owner's text", () => {
  it("falls back from Gujarati to English, then to the built-in wording", () => {
    expect(ownText("gu", "Hello", "નમસ્તે", "built-in")).toBe("નમસ્તે");
    expect(ownText("gu", "Hello", null, "built-in")).toBe("Hello");
    expect(ownText("en", null, "નમસ્તે", "built-in")).toBe("built-in");
  });
});

describe("booking calendar", () => {
  it("groups times into morning, afternoon and evening", () => {
    expect(["09:00", "11:45", "12:00", "16:45", "17:00", "20:30"].map(dayPart))
      .toEqual(["morning", "morning", "afternoon", "afternoon", "evening", "evening"]);
  });

  it("knows the weekday of a date without shifting time zones", () => {
    expect(weekdayOf("2026-12-01")).toBe(2);
    expect(weekdayOf("2026-12-06")).toBe(0);
  });
});
