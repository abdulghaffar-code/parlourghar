"use client";
import { QueryClient, QueryClientProvider, QueryCache, MutationCache } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useState } from "react";
import { Toaster } from "@/components/shared/Toaster";
import { RealtimeBridge } from "@/components/shared/RealtimeBridge";
import { GlamLoader } from "@/components/shared/GlamLoader";
import { RouteTransitionListener } from "@/components/shared/RouteTransitionListener";
import { notifyApiError } from "@/lib/api-error";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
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

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <RealtimeBridge />
      <RouteTransitionListener />
      <GlamLoader />
      <Toaster />
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
