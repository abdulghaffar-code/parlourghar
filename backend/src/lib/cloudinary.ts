/**
 * Image/file uploads via Cloudinary.
 *
 * Dev convenience: if Cloudinary isn't configured (no CLOUDINARY_* env vars),
 * uploads silently fall back to local disk storage (served at /uploads/*)
 * exactly like before this integration — so the app keeps working out of
 * the box without requiring a Cloudinary account for local development.
 */
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import { mkdirSync, writeFileSync } from "fs";
import { extname, join } from "path";

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET
  );
}

let configured = false;
function ensureConfigured() {
  if (configured) return;
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  configured = true;
}

/** Uploads a buffer to Cloudinary and returns its public HTTPS URL. */
function uploadToCloudinary(buffer: Buffer, originalName: string): Promise<string> {
  ensureConfigured();
  return new Promise((resolve, reject) => {
    // Cloudinary occasionally stalls on a slow/congested connection and never
    // calls back at all — without this, the request just hangs until the
    // FRONTEND's own 60s axios timeout gives up, leaving the user with a bare
    // "timeout of 60000ms exceeded" and no real reason. Failing here first
    // (comfortably under that 60s) means the client gets an actual, specific
    // error message instead of a silent network-level timeout.
    const timer = setTimeout(() => {
      reject(new Error("CLOUDINARY_TIMEOUT"));
    }, 40_000);
    const stream = cloudinary.uploader.upload_stream(
      { folder: "parlourghar", resource_type: "auto" },
      (err, result?: UploadApiResponse) => {
        clearTimeout(timer);
        if (err || !result) return reject(err ?? new Error("Cloudinary upload failed"));
        resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });
}

/** Writes a buffer to local disk (backend/uploads/) and returns its API-served URL. */
function uploadToLocalDisk(buffer: Buffer, originalName: string): string {
  const dir = join(process.cwd(), "uploads");
  mkdirSync(dir, { recursive: true });
  const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${extname(originalName)}`;
  writeFileSync(join(dir, filename), buffer);
  const apiUrl = process.env.API_URL ?? "http://localhost:3004";
  return `${apiUrl}/uploads/${filename}`;
}

/** Uploads a file buffer to Cloudinary if configured, else local disk. */
export async function uploadFile(buffer: Buffer, originalName: string): Promise<string> {
  if (isCloudinaryConfigured()) return uploadToCloudinary(buffer, originalName);
  return uploadToLocalDisk(buffer, originalName);
}
