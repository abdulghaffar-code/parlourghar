import { NextRequest, NextResponse } from "next/server";
import { authApi, type ApiErrorBody } from "@/lib/api-client";
import { resolveDestination } from "@/lib/redirect-map";
import { attachSessionCookies, buildRedirectUrl } from "@/lib/session";

export async function POST(req: NextRequest) {
  const { name, email, phone, area, password, role, redirectTo } = await req.json();

  const { ok, status, data } = await authApi.register({ name, email, phone, area, password, role });
  if (!ok || !("user" in data)) {
    const err = data as ApiErrorBody;
    const message = Array.isArray(err.message) ? err.message[0] : err.message;
    return NextResponse.json({ message: message ?? "Registration failed" }, { status: status || 400 });
  }

  const { user, tokens, exchangeToken } = data;
  // SALON_OWNER registrations land straight in parlour-web's onboarding wizard.
  const destination = resolveDestination(user, redirectTo);
  const redirectUrl = buildRedirectUrl(destination, exchangeToken);

  const res = NextResponse.json({ redirectUrl });
  attachSessionCookies(res, tokens);
  return res;
}
