import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { dictionaries, toLang } from "../src/lib/i18n";

const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");

function luminance(name: string): number {
  // white is built into Tailwind, so it is not declared in globals.css.
  const hex = name === "white" ? "ffffff" : css.match(new RegExp(`--color-${name}: #([0-9a-f]{6})`))?.[1];
  if (!hex) throw new Error(`Missing colour ${name}`);
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
}

describe("colour contrast (WCAG AA)", () => {
  it.each([
    ["charcoal", "ivory"],
    ["charcoal", "brass"],
    ["charcoal", "surface"],
    ["ink-soft", "ivory"],
    ["ink-soft", "surface"],
    ["brass-deep", "ivory"],
    ["barber", "surface"],
    ["brass", "charcoal"],
    ["ivory", "charcoal"],
    ["brass-deep", "surface"],
    ["brass-deep", "admin-bg"],
    ["charcoal", "admin-bg"],
    ["ink-soft", "admin-bg"],
    ["ink-soft", "white"],
    ["white", "danger"],
    ["success", "success-soft"],
    ["warning", "warning-soft"],
    ["danger", "danger-soft"],
    ["info", "info-soft"],
  ])("%s on %s is readable", (text, background) => {
    expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
  });

  it.each([
    ["line-strong", "ivory"],
    ["line-strong", "surface"],
    ["line-strong", "white"],
    ["line-strong", "admin-bg"],
    ["brass-deep", "ivory"],
    ["brass-deep", "white"],
    ["brass", "charcoal"],
  ])("edge or focus colour %s is visible on %s", (edge, background) => {
    expect(contrast(edge, background)).toBeGreaterThanOrEqual(3);
  });
});

describe("languages", () => {
  it("uses English unless Gujarati was chosen", () => {
    expect(toLang(undefined)).toBe("en");
    expect(toLang("fr")).toBe("en");
    expect(toLang("gu")).toBe("gu");
  });

  it("has no empty text in either language", () => {
    for (const dictionary of Object.values(dictionaries)) {
      expect(JSON.stringify(dictionary)).not.toContain('""');
    }
    expect(dictionaries.gu.highlights).toHaveLength(dictionaries.en.highlights.length);
  });
});
