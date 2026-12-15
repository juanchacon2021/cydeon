import { NextResponse, type NextRequest } from "next/server";
import { findOrCreateGoogleUser, roleForEmail } from "@/lib/users";
import { createSessionToken, verifyOAuthState, SESSION_COOKIE } from "@/lib/auth";

// Never log codes, tokens, URLs or profiles here.
function logFailure(reason: string, status?: number) {
  console.error(`[google-callback] ${reason}`, status ?? "");
}

function safeDestination(next: string | undefined, base: string, fallback: string) {
  if (!next?.startsWith("/")) return new URL(fallback, base);
  // Compare the resolved origin: "/\\evil.com" also leaves the site.
  const url = new URL(next, base);
  return url.origin === new URL(base).origin ? url : new URL(fallback, base);
}

function errorRedirect(reason: string) {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return NextResponse.redirect(new URL(`/login?error=${reason}`, base));
}

export async function GET(request: NextRequest) {
  if (request.nextUrl.searchParams.get("error")) {
    return errorRedirect("denied");
  }

  try {
    const code = request.nextUrl.searchParams.get("code");
    const state = request.nextUrl.searchParams.get("state");
    const stateCookie = request.cookies.get("google_oauth_state")?.value;

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI;

    if (!code || !state || !verifyOAuthState(state, stateCookie)) {
      logFailure("invalid code or state");
      return errorRedirect("state");
    }

    if (!clientId || !clientSecret || !redirectUri) {
      logFailure("missing env");
      return errorRedirect("token");
    }

    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenResponse.ok) {
      logFailure("token exchange failed", tokenResponse.status);
      return errorRedirect("token");
    }

    const tokenData = (await tokenResponse.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return errorRedirect("token");
    }

    const profileResponse = await fetch(
      "https://www.googleapis.com/oauth2/v2/userinfo",
      { headers: { Authorization: `Bearer ${tokenData.access_token}` } },
    );

    if (!profileResponse.ok) {
      logFailure("profile fetch failed", profileResponse.status);
      return errorRedirect("profile");
    }

    const profile = (await profileResponse.json()) as {
      email?: string;
      verified_email?: boolean; // v2/userinfo name; OpenID uses email_verified
      name?: string;
      picture?: string;
    };

    if (!profile.email || profile.verified_email !== true) {
      return errorRedirect("profile");
    }

    const user = await findOrCreateGoogleUser({
      email: profile.email,
      name: profile.name ?? profile.email,
      image: profile.picture ?? null,
    });

    const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
    const destination = safeDestination(
      request.cookies.get("google_oauth_next")?.value,
      base,
      roleForEmail(profile.email) === "admin" ? "/admin" : "/account",
    );

    const response = NextResponse.redirect(destination);
    response.cookies.set(SESSION_COOKIE, createSessionToken(user.id), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    response.cookies.delete("google_oauth_state");
    response.cookies.delete("google_oauth_next");

    return response;
  } catch (error) {
    if (
      error instanceof Error &&
      "digest" in error &&
      typeof (error as { digest?: unknown }).digest === "string" &&
      ((error as { digest: string }).digest.startsWith("NEXT_"))
    ) {
      throw error;
    }

    logFailure(error instanceof Error ? error.name : "unexpected error");
    return errorRedirect("google");
  }
}
