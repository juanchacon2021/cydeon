import { NextResponse, type NextRequest } from "next/server";
import { appendFile } from "node:fs/promises";
import path from "node:path";
import { findOrCreateGoogleUser, roleForEmail } from "@/lib/users";
import { createSessionToken, verifyOAuthState, SESSION_COOKIE } from "@/lib/auth";

async function debug(message: string, detail?: unknown) {
  const line = `[${new Date().toISOString()}] ${message}${
    detail === undefined ? "" : ` ${JSON.stringify(detail)}`
  }\n`;
  try {
    await appendFile(
      path.join(process.cwd(), "google-auth-debug.log"),
      line,
      "utf-8",
    );
  } catch {
    // ignore write failures
  }
  console.error(`[google-callback] ${message}`, detail ?? "");
}

function errorRedirect(reason: string) {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return NextResponse.redirect(new URL(`/login?error=${reason}`, base));
}

export async function GET(request: NextRequest) {
  await debug("callback hit", { url: request.url });

  const googleError = request.nextUrl.searchParams.get("error");
  if (googleError) {
    await debug("Google returned error", googleError);
    return errorRedirect("denied");
  }

  try {
    const code = request.nextUrl.searchParams.get("code");
    const state = request.nextUrl.searchParams.get("state");

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI;

    if (!code || !state || !verifyOAuthState(state)) {
      await debug("missing/invalid code or state", {
        hasCode: Boolean(code),
        hasState: Boolean(state),
      });
      return errorRedirect("state");
    }

    if (!clientId || !clientSecret || !redirectUri) {
      await debug("missing env", {
        hasClientId: Boolean(clientId),
        hasSecret: Boolean(clientSecret),
        hasRedirect: Boolean(redirectUri),
      });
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

    const tokenText = await tokenResponse.text();
    await debug("token exchange", { status: tokenResponse.status, body: tokenText });

    if (!tokenResponse.ok) {
      return errorRedirect("token");
    }

    let tokenData: { access_token?: string };
    try {
      tokenData = JSON.parse(tokenText);
    } catch {
      await debug("token response not JSON", tokenText);
      return errorRedirect("token");
    }

    if (!tokenData.access_token) {
      return errorRedirect("token");
    }

    const profileResponse = await fetch(
      "https://www.googleapis.com/oauth2/v2/userinfo",
      { headers: { Authorization: `Bearer ${tokenData.access_token}` } },
    );

    const profileText = await profileResponse.text();
    await debug("profile fetch", { status: profileResponse.status, body: profileText });

    if (!profileResponse.ok) {
      return errorRedirect("profile");
    }

    let profile: { email?: string; name?: string; picture?: string };
    try {
      profile = JSON.parse(profileText);
    } catch {
      await debug("profile not JSON", profileText);
      return errorRedirect("profile");
    }

    if (!profile.email) {
      return errorRedirect("profile");
    }

    const user = await findOrCreateGoogleUser({
      email: profile.email,
      name: profile.name ?? profile.email,
      image: profile.picture ?? null,
    });
    await debug("user created/found", { id: user.id, email: user.email });

    const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
    const next = request.cookies.get("google_oauth_next")?.value;
    const role = roleForEmail(profile.email);
    const destination =
      next && next.startsWith("/") && !next.startsWith("//")
        ? next
        : role === "admin"
          ? "/admin"
          : "/account";

    const response = NextResponse.redirect(new URL(destination, base));
    response.cookies.set(SESSION_COOKIE, createSessionToken(user.id), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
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

    await debug("unexpected error", {
      message: error instanceof Error ? error.message : String(error),
    });
    return errorRedirect("google");
  }
}
