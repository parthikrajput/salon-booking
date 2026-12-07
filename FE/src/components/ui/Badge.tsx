import type { ReactNode } from "react";
import { statusStyles, type Status } from "./Alert";

export function Badge({ tone = "neutral", children }: { tone?: Status | "neutral"; children: ReactNode }) {
  const style = tone === "neutral" ? "bg-charcoal/10 text-charcoal" : statusStyles[tone];
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${style}`}>{children}</span>;
}
