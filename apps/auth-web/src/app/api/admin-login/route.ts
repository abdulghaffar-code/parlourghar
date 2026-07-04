import { NextRequest, NextResponse } from "next/server";
import { authApi, type ApiErrorBody } from "@/lib/api-client";
import { resolveDestination } from "@/lib/redirect-map";
import { attachSessionCookies, buildRedirectUrl } from "@/lib/session";

export async function POST(req: NextRequest) {
  const { email, password, redirectTo } = await req.json();

  const { ok, status, data } = await authApi.login(email, password);
  if (!ok || !("user" in data)) {
    const err = data as ApiErrorBody;
    const message = Array.isArray(err.message) ? err.message[0] : err.message;
    return NextResponse.json({ message: message ?? "Invalid credentials" }, { status: status || 401 });
  }

  const { user, tokens, exchangeToken } = data;
  if (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ message: "Access denied. Admin credentials required." }, { status: 403 });
  }

  const destination = resolveDestination(user, redirectTo);
  const redirectUrl = buildRedirectUrl(destination, exchangeToken);

  const res = NextResponse.json({ redirectUrl });
  attachSessionCookies(res, tokens);
  return res;
}
