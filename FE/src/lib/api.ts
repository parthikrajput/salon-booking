import { API_URL } from "./config";
import { getSupabase } from "./supabase";

export type AdminCheck = "ok" | "denied" | "unavailable";

export async function checkAdmin(accessToken: string): Promise<AdminCheck> {
  try {
    const res = await fetch(`${API_URL}/api/admin/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.ok) return "ok";
    return res.status === 401 || res.status === 403 ? "denied" : "unavailable";
  } catch {
    return "unavailable";
  }
}

// Throws an Error whose message can be shown to the admin.
async function send<T>(path: string, init: RequestInit): Promise<T> {
  const session = (await getSupabase()?.auth.getSession())?.data.session;
  if (!session) throw new Error("Please log in again.");
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${session.access_token}`);

  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/admin${path}`, { ...init, headers });
  } catch {
    throw new Error("Cannot reach the server.");
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.error ?? "Something went wrong.");
  return body as T;
}

export const adminGet = <T>(path: string) => send<T>(path, { method: "GET" });

export const adminSave = (method: "POST" | "PUT", path: string, body: unknown) =>
  send<unknown>(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const adminDelete = (path: string) => send<unknown>(path, { method: "DELETE" });

export async function uploadImage(file: File): Promise<string> {
  const { url } = await send<{ url: string }>("/uploads", {
    method: "POST",
    headers: { "Content-Type": file.type },
    body: file,
  });
  return url;
}
