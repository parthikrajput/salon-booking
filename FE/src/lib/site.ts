import { cache } from "react";
import { API_URL } from "./config";
import type { Site } from "./types";

// null when the backend cannot be reached; pages then show a friendly message.
export const getSite = cache(async (): Promise<Site | null> => {
  try {
    const res = await fetch(`${API_URL}/api/site`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    return res.ok ? ((await res.json()) as Site) : null;
  } catch {
    return null;
  }
});
