import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth";

// Plain form POST (full page load) so the navbar refreshes its auth state.
export async function POST() {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const response = NextResponse.redirect(new URL("/", base), 303);
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
