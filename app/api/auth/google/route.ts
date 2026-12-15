import { NextResponse, type NextRequest } from "next/server";
import { createOAuthState } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;

  if (!clientId || !redirectUri) {
    const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
    return NextResponse.redirect(new URL("/login?error=google", base));
  }

  const state = createOAuthState();
  const next = request.nextUrl.searchParams.get("next");

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", state);
  url.searchParams.set("prompt", "select_account");

  const response = NextResponse.redirect(url);

  const cookieOptions = {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  } as const;

  response.cookies.set("google_oauth_state", state, cookieOptions);

  // Preserve the post-login destination (e.g. ?next=/admin) across OAuth.
  // The callback validates it before redirecting.
  if (next) {
    response.cookies.set("google_oauth_next", next, cookieOptions);
  } else {
    response.cookies.delete("google_oauth_next");
  }

  return response;
}
