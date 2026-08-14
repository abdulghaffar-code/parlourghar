"use client";
import { QueryClient, QueryClientProvider, QueryCache, MutationCache } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useAuthStore } from "@/store/authStore";
import { authApi } from "@/lib/api-client";
import { Toaster } from "@/components/shared/Toaster";
import { RealtimeBridge } from "@/components/shared/RealtimeBridge";
import { SessionCacheGuard } from "@/components/shared/SessionCacheGuard";
import { ReviewPromptModal } from "@/components/shared/ReviewPromptModal";
import { notifyApiError } from "@/lib/api-error";

const Devtools = dynamic(
  () => import("@tanstack/react-query-devtools").then((m) => m.ReactQueryDevtools),
  { ssr: false }
);

/**
 * Syncs the cached profile with the server whenever a session is present, so
 * status changes made elsewhere (e.g. an admin approving a salon) show up on
 * the next page load instead of the stale cached onboardingStatus. Renders
 * nothing — purely a side-effect.
 */
function UserSync() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const userId = useAuthStore((s) => s.user?.id);

  useEffect(() => {
    if (!isAuthenticated || !userId) return;
    authApi
      .me()
      .then(({ data }) => {
        if (data) useAuthStore.getState().updateUser(data);
      })
      .catch(() => {});
  }, [isAuthenticated, userId]);

  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 5 * 60 * 1000,
            refetchOnWindowFocus: false,
            refetchOnMount: false,
            retry: 1,
          },
        },
        // Any failed user action (booking, save, cancel, favorite…) shows a toast,
        // unless the mutation opts out with meta.silent (it toasts itself).
        mutationCache: new MutationCache({
          onError: (error, _vars, _ctx, mutation) => {
            if (mutation.meta?.silent) return;
            notifyApiError(error, "Action failed");
          },
        }),
        // Failed background fetches show a toast too, unless the query opts out
        // with meta.silent (pages that already fall back to mock data).
        queryCache: new QueryCache({
          onError: (error, query) => {
            if (query.meta?.silent) return;
            notifyApiError(error, "Couldn't load data");
          },
        }),
      })
  );

  // Defer Zustand persist rehydration until after React hydration completes.
  // This prevents the server HTML (which has default/inital state) from
  // mismatching the client HTML (which would otherwise eagerly read persisted
  // session state from sessionStorage synchronously during the first render).
  useEffect(() => {
    useAuthStore.persist.rehydrate();
  }, []);


  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <RealtimeBridge />
      <UserSync />
      <SessionCacheGuard />
      <Toaster />
      <ReviewPromptModal />
      {process.env.NODE_ENV === "development" && (
        <Devtools initialIsOpen={false} />
      )}
    </QueryClientProvider>
  );
}
