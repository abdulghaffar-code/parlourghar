"use client";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { authApi } from "@/lib/api-client";
import { useAuthStore } from "@/store/authStore";
import type { LoginFormValues, RegisterFormValues } from "@/lib/validators/auth";

export function useLogin() {
  const { setAuth } = useAuthStore();
  const router = useRouter();

  return useMutation({
    mutationFn: ({ email, password }: LoginFormValues) =>
      authApi.login(email, password),
    onSuccess: ({ data }) => {
      setAuth(data.user, data.tokens.accessToken, data.tokens.refreshToken);
      router.push("/");
    },
  });
}

export function useRegister() {
  const { setAuth } = useAuthStore();
  const router = useRouter();

  return useMutation({
    mutationFn: (values: RegisterFormValues) =>
      authApi.register({
        name: values.name,
        email: values.email,
        phone: values.phone,
        area: values.area,
        password: values.password,
        role: "CLIENT",
      }),
    onSuccess: ({ data }) => {
      setAuth(data.user, data.tokens.accessToken, data.tokens.refreshToken);
      router.push("/find-parlour");
    },
  });
}

export function useLogout() {
  const { clearAuth } = useAuthStore();
  const router = useRouter();

  return () => {
    clearAuth();
    router.push("/");
  };
}
