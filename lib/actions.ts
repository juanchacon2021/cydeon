"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { addSubscriber } from "./subscribers";
import { createOrder } from "./orders";
import {
  clearAdminSession,
  getSessionUserId,
  setAdminSession,
  setUserSession,
  verifyAdminPassword,
} from "./auth";
import { getUserByEmail, createCredentialsUser } from "./users";
import { hashPassword, verifyPassword } from "./password";
import { PRODUCT } from "./config";

export type SubscribeState = {
  status?: "success" | "error";
  message?: string;
};

export type PlaceOrderState = {
  status?: "error";
  message?: string;
};

export type AdminLoginState = {
  status?: "error";
  message?: string;
};

export type AuthState = {
  status?: "error";
  message?: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function safeNext(formData: FormData): string {
  const next = String(formData.get("next") ?? "/");
  if (next.startsWith("/") && !next.startsWith("//")) return next;
  return "/";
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

  if (!EMAIL_RE.test(email)) {
    return { status: "error", message: "Please enter a valid email." };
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

// --- Auth ---

export async function register(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (!name || name.length < 2) {
    return { status: "error", message: "Please enter your full name." };
  }
  if (!EMAIL_RE.test(email)) {
    return { status: "error", message: "Please enter a valid email." };
  }
  if (password.length < 8) {
    return { status: "error", message: "Password must be at least 8 characters." };
  }
  if (password !== confirm) {
    return { status: "error", message: "Passwords do not match." };
  }

  const existing = await getUserByEmail(email);
  if (existing) {
    return { status: "error", message: "An account with this email already exists." };
  }

  const passwordHash = await hashPassword(password);
  const user = await createCredentialsUser({ name, email, passwordHash });

  await setUserSession(user.id);
  redirect(safeNext(formData));
}

export async function login(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!EMAIL_RE.test(email) || !password) {
    return { status: "error", message: "Invalid email or password." };
  }

  const user = await getUserByEmail(email);
  if (!user || !user.passwordHash) {
    return { status: "error", message: "Invalid email or password." };
  }

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    return { status: "error", message: "Invalid email or password." };
  }

  await setUserSession(user.id);
  redirect(safeNext(formData));
}

// --- Orders ---

export async function placeOrder(
  _prevState: PlaceOrderState,
  formData: FormData,
): Promise<PlaceOrderState> {
  const userId = await getSessionUserId();
  if (!userId) {
    return { status: "error", message: "Please sign in to place your order." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const country = String(formData.get("country") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const postalCode = String(formData.get("postalCode") ?? "").trim();
  const paymentMethod = String(formData.get("paymentMethod") ?? "card");
  const quantity = Number.parseInt(String(formData.get("quantity") ?? "1"), 10);

  if (!name || !email || !country || !address || !city || !postalCode) {
    return { status: "error", message: "Please complete all required fields." };
  }

  if (!EMAIL_RE.test(email)) {
    return { status: "error", message: "Please enter a valid email address." };
  }

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > PRODUCT.maxPerOrder) {
    return {
      status: "error",
      message: `You may order between 1 and ${PRODUCT.maxPerOrder} pieces.`,
    };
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

  revalidatePath("/");
  redirect(`/order/${order.id}`);
}

// --- Admin ---

export async function adminLogin(
  _prevState: AdminLoginState,
  formData: FormData,
): Promise<AdminLoginState> {
  const password = String(formData.get("password") ?? "");

  if (!password) {
    return { status: "error", message: "Enter your password." };
  }

  const ok = await verifyAdminPassword(password);
  if (!ok) {
    return { status: "error", message: "Incorrect password." };
  }

  await setAdminSession();
  redirect("/admin");
}

export async function adminLogout(): Promise<void> {
  await clearAdminSession();
  redirect("/admin");
}
