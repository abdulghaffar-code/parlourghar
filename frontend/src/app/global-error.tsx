"use client";

import { useEffect } from "react";
import "./globals.css";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to the console for debugging.
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body>
        <main className="flex min-h-screen items-center justify-center bg-[#FAF7F2] px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-xl">
            <h1 className="text-2xl font-bold text-gray-900">Something went wrong</h1>
            <p className="mt-2 text-sm text-gray-500">
              A critical error occurred. Please try again.
            </p>
            {error?.digest && (
              <p className="mt-3 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-400">
                Error ID: {error.digest}
              </p>
            )}
            <button
              onClick={reset}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-purple-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-purple-800"
            >
              Try Again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
