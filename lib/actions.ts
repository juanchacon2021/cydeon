"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { addSubscriber } from "./subscribers";
import { attachStripeCheckoutSession, createOrder, updateOrderStatus } from "./orders";
import { setUserSession } from "./auth";
import {
  createCredentialsUser,
  getUserByEmail,
  roleForEmail,
  setEmailVerificationToken,
  syncUserRole,
  updateUserName,
  withSession,
} from "./users";
import { hashPassword, verifyPassword } from "./password";
import { PRODUCT } from "./config";
import { randomBytes } from "node:crypto";
import { isValidEmail, sanitizeText } from "./validate";
import { rateLimit } from "./rate-limit";
import { createCheckoutSession } from "./stripe";

export type SubscribeState = {
  status?: "success" | "error";
  message?: string;
};

export type PlaceOrderState = {
  status?: "error";
  message?: string;
};

export type AuthState = {
  status?: "error" | "success";
  message?: string;
};

export type VerifyState = {
  status?: "success" | "error";
  message?: string;
};

function safeNext(formData: FormData, role: string): string {
  const next = String(formData.get("next") ?? "");
  if (next.startsWith("/") && !next.startsWith("//")) return next;
  return role === "admin" ? "/admin" : "/account";
}

// --- Newsletter ---

export async function subscribe(
  _prevState: SubscribeState,
  formData: FormData,
): Promise<SubscribeState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();

  if (!email) {
    return { status: "error", message: "Please enter your email." };
  }

  if (!isValidEmail(email)) {
    return { status: "error", message: "Please enter a valid email." };
  }

  const rl = rateLimit(`subscribe:${email}`, 5, 60 * 60 * 1000);
  if (!rl.ok) {
    return { status: "error", message: "Too many requests. Please try again later." };
  }

  try {
    await addSubscriber(email);
  } catch (error) {
    if (error instanceof Error && error.message === "DUPLICATE") {
      return { status: "success", message: "You are already on the list." };
    }
    return { status: "error", message: "Something went wrong. Please try again." };
  }

  return { status: "success", message: "Thank you for joining the legacy." };
}

// --- Email verification ---

async function sendVerificationEmail(email: string, token: string): Promise<void> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const verificationUrl = `${base}/api/auth/verify-email?token=${encodeURIComponent(token)}`;

  if (process.env.RESEND_API_KEY) {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL ?? "CYDEON <onboarding@resend.dev>",
        to: [email],
        subject: "Verify your CYDEON account",
        html: `<p>Welcome to CYDEON.</p><p><a href="${verificationUrl}">Verify my email</a></p><p>This link expires in 24 hours.</p>`,
      }),
    });
  } else if (process.env.NODE_ENV === "development") {
    console.log(`[CYDEON] Email verification link for ${email}: ${verificationUrl}`);
  }
}

export async function resendVerification(
  _prevState: VerifyState,
  formData: FormData,
): Promise<VerifyState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();

  if (!isValidEmail(email)) {
    return { status: "error", message: "Please enter a valid email." };
  }

  const rl = rateLimit(`resend:${email}`, 3, 60 * 60 * 1000);
  if (!rl.ok) {
    return { status: "error", message: "Too many requests. Please try again later." };
  }

  const user = await getUserByEmail(email);

  // Don't reveal whether an account exists for a given address.
  if (!user) {
    return {
      status: "success",
      message:
        "If an account exists for that email, a new verification link is on its way.",
    };
  }

  if (user.emailVerified) {
    return { status: "success", message: "That email is already verified — you can sign in." };
  }

  const token = randomBytes(32).toString("hex");
  await setEmailVerificationToken(user.id, token);
  await sendVerificationEmail(email, token);

  return { status: "success", message: "Verification email sent. Check your inbox." };
}

// --- Auth ---

export async function register(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const name = sanitizeText(String(formData.get("name") ?? ""), 100);
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (!name || name.length < 2) {
    return { status: "error", message: "Please enter your full name." };
  }
  if (!isValidEmail(email)) {
    return { status: "error", message: "Please enter a valid email." };
  }
  if (password.length < 8) {
    return { status: "error", message: "Password must be at least 8 characters." };
  }
  if (password !== confirm) {
    return { status: "error", message: "Passwords do not match." };
  }

  const rl = rateLimit(`register:${email}`, 5, 60 * 60 * 1000);
  if (!rl.ok) {
    return { status: "error", message: "Too many sign-up attempts. Please try again later." };
  }

  const existing = await getUserByEmail(email);
  if (existing) {
    return { status: "error", message: "An account with this email already exists." };
  }

  const passwordHash = await hashPassword(password);
  const user = await createCredentialsUser({ name, email, passwordHash });
  const token = randomBytes(32).toString("hex");
  await setEmailVerificationToken(user.id, token);
  await sendVerificationEmail(email, token);

  return {
    status: "success",
    message: "Account created. Check your email and verify it before signing in.",
  };
}

export async function login(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!isValidEmail(email) || !password) {
    return { status: "error", message: "Invalid email or password." };
  }

  const rl = rateLimit(`login:${email}`, 10, 15 * 60 * 1000);
  if (!rl.ok) {
    return {
      status: "error",
      message: `Too many sign-in attempts. Try again in ${rl.retryAfterSec}s.`,
    };
  }

  const user = await getUserByEmail(email);
  if (!user || !user.passwordHash) {
    return { status: "error", message: "Invalid email or password." };
  }

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    return { status: "error", message: "Invalid email or password." };
  }

  if (!user.emailVerified) {
    return {
      status: "error",
      message: "Please verify your email address before signing in.",
    };
  }

  await syncUserRole(user.id, email);
  await setUserSession(user.id);
  redirect(safeNext(formData, roleForEmail(email)));
}

// --- Orders ---

export async function placeOrder(
  _prevState: PlaceOrderState,
  formData: FormData,
): Promise<PlaceOrderState> {
  return withSession(async (user) => {
    if (!user) {
      return { status: "error", message: "Please sign in to place your order." };
    }
    if (user.role === "admin") {
      return { status: "error", message: "Admins cannot place orders." };
    }
    if (!user.emailVerified) {
      return {
        status: "error",
        message: "Please verify your email before placing your order.",
      };
    }
    const userId = user.id;

  const name = sanitizeText(String(formData.get("name") ?? ""), 100);
  const email = sanitizeText(String(formData.get("email") ?? ""), 254).toLowerCase();
  const country = sanitizeText(String(formData.get("country") ?? ""), 100);
  const address = sanitizeText(String(formData.get("address") ?? ""), 200);
  const city = sanitizeText(String(formData.get("city") ?? ""), 100);
  const postalCode = sanitizeText(String(formData.get("postalCode") ?? ""), 20);
  const paymentMethod = formData.get("paymentMethod") === "paypal" ? "paypal" : "card";
  const quantity = Number.parseInt(String(formData.get("quantity") ?? "1"), 10);

  if (!name || !email || !country || !address || !city || !postalCode) {
    return { status: "error", message: "Please complete all required fields." };
  }

  if (!isValidEmail(email)) {
    return { status: "error", message: "Please enter a valid email address." };
  }

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > PRODUCT.maxPerOrder) {
    return {
      status: "error",
      message: `You may order between 1 and ${PRODUCT.maxPerOrder} pieces.`,
    };
  }

  if (paymentMethod !== "card") {
    return { status: "error", message: "Only card payments are available currently." };
  }

  let order;
  try {
    order = await createOrder({
      name,
      email,
      country,
      address,
      city,
      postalCode,
      paymentMethod,
      quantity,
      userId,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "SOLD_OUT") {
      return { status: "error", message: "This drop is sold out." };
    }
    return { status: "error", message: "Something went wrong. Please try again." };
  }

    // Create a checkout session for the order
    try {
      const origin = process.env.NEXT_PUBLIC_SITE_URL;
      if (!origin) throw new Error("SITE_URL_NOT_CONFIGURED");

      const session = await createCheckoutSession({
        orderId: order.id,
        userId,
        name,
        email,
        quantity,
        amountUsd: order.amountUsd,
        origin,
      });

      if (!session.url) throw new Error("STRIPE_SESSION_NO_URL");

      await attachStripeCheckoutSession(order.id, session.id);
      revalidatePath("/");
      redirect(session.url);
    } catch (error) {
      if (error instanceof Error && error.message === "NEXT_REDIRECT") throw error;
      return {
        status: "error" as const,
        message: "Payment could not be started. Please try again.",
      };
    }
  });
}

// --- Admin ---

export async function markOrderPaid(formData: FormData): Promise<void> {
  await withSession(async (user) => {
    if (!user || user.role !== "admin") return;

    const id = String(formData.get("id") ?? "");
    if (id) {
      await updateOrderStatus(id, "paid");
    }

    revalidatePath("/admin");
  });
}

export async function updateProfile(formData: FormData): Promise<void> {
  await withSession(async (user) => {
    if (!user) return;

    const name = sanitizeText(String(formData.get("name") ?? ""), 100);
    if (name.length >= 2) {
      await updateUserName(user.id, name);
    }

    revalidatePath("/account");
  });
}
