import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { HttpError } from "./errors.js";

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const BUCKET = "images";

export type ImageStorage = (name: string, data: Buffer, type: string) => Promise<string>;

// Judged by the file's first bytes: the name and Content-Type can claim anything.
export function detectImage(data: Buffer): { type: string; extension: string } | null {
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) {
    return { type: "image/jpeg", extension: "jpg" };
  }
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { type: "image/png", extension: "png" };
  }
  if (data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP") {
    return { type: "image/webp", extension: "webp" };
  }
  return null;
}

export async function saveImage(storage: ImageStorage, data: unknown): Promise<string> {
  const image = Buffer.isBuffer(data) ? detectImage(data) : null;
  if (!image) throw new HttpError(400, "Choose a JPG, PNG or WebP image");
  return storage(`${randomUUID()}.${image.extension}`, data as Buffer, image.type);
}

export function supabaseImageStorage(url: string, serviceRoleKey: string): ImageStorage {
  const { storage } = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const upload = (name: string, data: Buffer, type: string) =>
    storage.from(BUCKET).upload(name, data, { contentType: type });

  return async (name, data, type) => {
    let { error } = await upload(name, data, type);
    if (error && /bucket not found/i.test(error.message)) {
      // First upload on a new project: create the public bucket.
      const created = await storage.createBucket(BUCKET, {
        public: true,
        fileSizeLimit: MAX_IMAGE_BYTES,
        allowedMimeTypes: IMAGE_TYPES,
      });
      if (created.error && !/already exists/i.test(created.error.message)) throw created.error;
      ({ error } = await upload(name, data, type));
    }
    if (error) throw error;
    return storage.from(BUCKET).getPublicUrl(name).data.publicUrl;
  };
}
