import { createClient } from "@supabase/supabase-js";
import type { RequestHandler } from "express";

export type AuthUser = { id: string; email: string; role: string | undefined };
export type VerifyToken = (token: string) => Promise<AuthUser | null>;

export function supabaseVerifier(url: string, serviceRoleKey: string): VerifyToken {
  const client = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return async (token) => {
    const { data, error } = await client.auth.getUser(token);
    if (error) {
      // 4xx means a bad token; anything else is Supabase being unreachable.
      if (error.status && error.status < 500) return null;
      throw error;
    }
    return {
      id: data.user.id,
      email: data.user.email ?? "",
      role: data.user.app_metadata?.role as string | undefined,
    };
  };
}

// A signed-in user is not enough: only app_metadata.role, which users cannot edit, grants admin.
export function requireAdmin(verify: VerifyToken | null): RequestHandler {
  return async (req, res, next) => {
    if (!verify) {
      res.status(503).json({ error: "Admin login is not set up" });
      return;
    }
    const [scheme, token] = (req.headers.authorization ?? "").split(" ");
    if (scheme !== "Bearer" || !token) {
      res.status(401).json({ error: "Please log in" });
      return;
    }
    const user = await verify(token);
    if (!user) {
      res.status(401).json({ error: "Please log in" });
      return;
    }
    if (user.role !== "admin") {
      res.status(403).json({ error: "Not allowed" });
      return;
    }
    res.locals.admin = user;
    next();
  };
}
