import Link from "next/link";
import { SearchX } from "lucide-react";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FBF4F1] px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-10 text-center shadow-xl">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-purple-50">
          <SearchX className="h-8 w-8 text-brand-purple-600" />
        </div>
        <p className="mt-5 text-5xl font-extrabold text-brand-purple-700">404</p>
        <h1 className="mt-2 text-xl font-bold text-gray-900">Page not found</h1>
        <p className="mt-2 text-sm text-gray-500">
          The page you&apos;re looking for doesn&apos;t exist or may have moved.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/"
            className="rounded-xl bg-brand-purple-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-purple-800"
          >
            Back to Home
          </Link>
          <Link
            href="/find-parlour"
            className="rounded-xl border border-brand-purple-300 px-6 py-2.5 text-sm font-semibold text-brand-purple-700 transition-colors hover:bg-brand-purple-50"
          >
            Find a Parlour
          </Link>
        </div>
      </div>
    </main>
  );
}
