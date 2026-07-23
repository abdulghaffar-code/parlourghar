import { isAxiosError } from "axios";
import { useToastStore } from "@/store/toastStore";

/** Pull the most useful, human-readable message out of any thrown error. */
export function getApiErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    // No response at all → the server is unreachable
    if (!error.response) {
      return "Can't reach the server. Please check your connection and try again.";
    }
    const data = error.response.data as { message?: unknown } | undefined;
    const msg = data?.message;
    if (typeof msg === "string" && msg.trim()) return msg;
    // Zod validation errors come back as a flattened object — surface the first one
    if (msg && typeof msg === "object") {
      const fieldErrors = (msg as { fieldErrors?: Record<string, string[]> }).fieldErrors;
      const first = fieldErrors && Object.values(fieldErrors).flat()[0];
      if (first) return first;
    }
    if (error.response.status === 401) return "Your session has expired. Please sign in again.";
    if (error.response.status === 403) return "You don't have permission to do that.";
    if (error.response.status === 404) return "That item could not be found.";
    if (error.response.status >= 500) return "Something went wrong on our side. Please try again.";
    return error.message || "Request failed.";
  }
  if (error instanceof Error && error.message) return error.message;
  return "Something went wrong. Please try again.";
}

// Avoid spamming the same message repeatedly (e.g. many queries failing at once)
let lastMessage = "";
let lastAt = 0;

/** Show a toast describing an API/client error to the user. */
export function notifyApiError(error: unknown, title = "Something went wrong") {
  const description = getApiErrorMessage(error);
  const now = Date.now();
  if (description === lastMessage && now - lastAt < 4000) return; // dedupe bursts
  lastMessage = description;
  lastAt = now;

  useToastStore.getState().push({ variant: "error", title, description });
}
