import { NextRequest, NextResponse } from "next/server";
import { verifyEmailToken } from "@/lib/users";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token")?.trim();
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? request.nextUrl.origin;

  if (!token) {
    return NextResponse.redirect(new URL("/login?verified=invalid", base));
  }

  const user = await verifyEmailToken(token);
  if (!user) {
    return NextResponse.redirect(new URL("/login?verified=invalid", base));
  }

  return NextResponse.redirect(new URL("/login?verified=success", base));
}
