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
import { verificationEmail } from "./email-templates";
import {
  isValidEmail,
  isValidNationalId,
  isValidPaymentReference,
  isValidVenezuelanPhone,
  sanitizeText,
} from "./validate";
import { rateLimit } from "./rate-limit";
import { createCheckoutSession } from "./stripe";
import { getBcvUsdRate, getCustomerRegion } from "./location";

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
  const fallback = role === "admin" ? "/admin" : "/account";
  const next = String(formData.get("next") ?? "");
  if (!next.startsWith("/")) return fallback;
  // "/\\evil.com" also leaves the site, so compare the resolved origin.
  const url = new URL(next, "http://internal.invalid");
  if (url.origin !== "http://internal.invalid" || url.pathname.startsWith("//")) {
    return fallback;
  }
  return url.pathname + url.search + url.hash;
}

// --- Newsletter ---

export async function subscribe(
  _prevState: SubscribeState,
  formData: FormData,
): Promise<SubscribeState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();

  if (!email) {
    return { status: "error", message: "Ingresa tu correo electrónico." };
  }

  if (!isValidEmail(email)) {
    return { status: "error", message: "Ingresa un correo electrónico válido." };
  }

  const rl = rateLimit(`subscribe:${email}`, 5, 60 * 60 * 1000);
  if (!rl.ok) {
    return { status: "error", message: "Demasiadas solicitudes. Por favor intenta de nuevo más tarde." };
  }

  try {
    await addSubscriber(email);
  } catch (error) {
    if (error instanceof Error && error.message === "DUPLICATE") {
      return { status: "success", message: "Ya estás en la lista." };
    }
    return { status: "error", message: "Algo salió mal. Por favor intenta de nuevo." };
  }

  return { status: "success", message: "Gracias por unirte a la legión." };
}

// --- Email verification ---

const EMAIL_FAILED = "No pudimos enviar el correo de verificación. Intenta reenviarlo en unos minutos.";

/** Returns false when the email could not be sent. */
async function sendVerificationEmail(email: string, token: string, name?: string | null): Promise<boolean> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const verificationUrl = `${base}/api/auth/verify-email?token=${encodeURIComponent(token)}`;

  if (!process.env.RESEND_API_KEY) {
    // Outside production there is nothing to send: print the link instead.
    if (process.env.NODE_ENV === "production") {
      console.error("[resend] RESEND_API_KEY is not set");
      return false;
    }
    console.log(`[CYDEON] Enlace de verificación de correo para ${email}: ${verificationUrl}`);
    return true;
  }

  const content = verificationEmail({ name, url: verificationUrl, siteUrl: base });

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL ?? "CYDEON <onboarding@resend.dev>",
        to: [email],
        subject: content.subject,
        html: content.html,
        text: content.text,
      }),
    });
    if (!response.ok) console.error("[resend] send failed", response.status);
    return response.ok;
  } catch {
    console.error("[resend] request failed");
    return false;
  }
}

export async function resendVerification(
  _prevState: VerifyState,
  formData: FormData,
): Promise<VerifyState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();

  if (!isValidEmail(email)) {
    return { status: "error", message: "Por favor ingresa un correo electrónico válido." };
  }

  const rl = rateLimit(`resend:${email}`, 3, 60 * 60 * 1000);
  if (!rl.ok) {
    return { status: "error", message: "Demasiadas solicitudes. Por favor intenta de nuevo más tarde." };
  }

  const user = await getUserByEmail(email);

  // Don't reveal whether an account exists for a given address.
  if (!user) {
    return {
      status: "success",
      message:
        "Si existe una cuenta para ese correo, se ha enviado un nuevo enlace de verificación.",
    };
  }

  if (user.emailVerified) {
    return { status: "success", message: "Ese correo ya está verificado — puedes iniciar sesión." };
  }

  const token = randomBytes(32).toString("hex");
  await setEmailVerificationToken(user.id, token);
  if (!(await sendVerificationEmail(email, token, user.name))) {
    return { status: "error", message: EMAIL_FAILED };
  }

  return { status: "success", message: "Correo de verificación enviado. Revisa tu bandeja de entrada." };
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
    return { status: "error", message: "Por favor ingresa tu nombre completo." };
  }
  if (!isValidEmail(email)) {
    return { status: "error", message: "Por favor ingresa un correo electrónico válido." };
  }
  if (password.length < 8) {
    return { status: "error", message: "La contraseña debe tener al menos 8 caracteres." };
  }
  if (password !== confirm) {
    return { status: "error", message: "Las contraseñas no coinciden." };
  }

  const rl = rateLimit(`register:${email}`, 5, 60 * 60 * 1000);
  if (!rl.ok) {
    return { status: "error", message: "Demasiados intentos de registro. Por favor intenta de nuevo más tarde." };
  }

  const existing = await getUserByEmail(email);
  if (existing) {
    return { status: "error", message: "Ya existe una cuenta con este correo electrónico." };
  }

  const passwordHash = await hashPassword(password);
  const user = await createCredentialsUser({ name, email, passwordHash });
  const token = randomBytes(32).toString("hex");
  await setEmailVerificationToken(user.id, token);
  if (!(await sendVerificationEmail(email, token, name))) {
    return { status: "error", message: `Tu cuenta fue creada. ${EMAIL_FAILED}` };
  }

  return {
    status: "success",
    message: "Cuenta creada. Revisa tu correo electrónico y verifica tu cuenta antes de iniciar sesión.",
  };
}

export async function login(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!isValidEmail(email) || !password) {
    return { status: "error", message: "Correo electrónico o contraseña inválidos." };
  }

  const rl = rateLimit(`login:${email}`, 10, 15 * 60 * 1000);
  if (!rl.ok) {
    return {
      status: "error",
      message: `Demasiados intentos de inicio de sesión. Intenta de nuevo en ${rl.retryAfterSec}s.`,
    };
  }

  const user = await getUserByEmail(email);
  if (!user || !user.passwordHash) {
    return { status: "error", message: "Correo electrónico o contraseña inválidos." };
  }

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    return { status: "error", message: "Correo electrónico o contraseña inválidos." };
  }

  if (!user.emailVerified) {
    return {
      status: "error",
      message: "Por favor verifica tu dirección de correo electrónico antes de iniciar sesión.",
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
      return { status: "error", message: "Por favor inicia sesión para realizar tu pedido." };
    }
    if (user.role === "admin") {
      return { status: "error", message: "Los administradores no pueden realizar pedidos." };
    }
    if (!user.emailVerified) {
      return {
        status: "error",
        message: "Por favor verifica tu correo electrónico antes de realizar tu pedido.",
      };
    }
    const userId = user.id;

  const name = sanitizeText(String(formData.get("name") ?? ""), 100);
  const email = sanitizeText(String(formData.get("email") ?? ""), 254).toLowerCase();
  const country = sanitizeText(String(formData.get("country") ?? ""), 100);
  const address = sanitizeText(String(formData.get("address") ?? ""), 200);
  const city = sanitizeText(String(formData.get("city") ?? ""), 100);
  const postalCode = sanitizeText(String(formData.get("postalCode") ?? ""), 20);
  const nationalId = sanitizeText(String(formData.get("nationalId") ?? ""), 20);
  const phone = sanitizeText(String(formData.get("phone") ?? ""), 30);
  const state = sanitizeText(String(formData.get("state") ?? ""), 100);
  const municipality = sanitizeText(String(formData.get("municipality") ?? ""), 100);
  const shippingMethod = sanitizeText(String(formData.get("shippingMethod") ?? "us_delivery"), 30);
  const shippingAgency = sanitizeText(String(formData.get("shippingAgency") ?? ""), 150);
  const shippingReference = sanitizeText(String(formData.get("shippingReference") ?? ""), 300);
  const paymentReference = sanitizeText(String(formData.get("paymentReference") ?? ""), 100);
  const paymentMethod = sanitizeText(String(formData.get("paymentMethod") ?? "card"), 30);
  const quantity = Number.parseInt(String(formData.get("quantity") ?? "1"), 10);
  const region = await getCustomerRegion();
  const bcvUsdRate = region === "VE" ? await getBcvUsdRate() : null;

  if (!name || !email) {
    return { status: "error", message: "Completa todos los campos obligatorios." };
  }

  if (!isValidEmail(email)) {
    return { status: "error", message: "Ingresa un correo electrónico válido." };
  }

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > PRODUCT.maxPerOrder) {
    return { status: "error", message: `Puedes solicitar entre 1 y ${PRODUCT.maxPerOrder} piezas.` };
  }

  if (region === "US" && (!country || !address || !city || !postalCode)) {
    return { status: "error", message: "Completa todos los datos de envío." };
  }

  if (region === "VE") {
    if (!nationalId || !phone || !state) {
      return { status: "error", message: "Completa cédula, teléfono y estado." };
    }

    if (!isValidNationalId(nationalId)) {
      return { status: "error", message: "Ingresa una cédula válida, por ejemplo V-12345678." };
    }

    if (!isValidVenezuelanPhone(phone)) {
      return { status: "error", message: "Ingresa un teléfono venezolano válido, por ejemplo 0412-1234567." };
    }

    if (!["pagomovil", "transferencia", "binance", "zelle"].includes(paymentMethod)) {
      return { status: "error", message: "Selecciona un método de pago venezolano válido." };
    }

    if (!paymentReference) {
      return { status: "error", message: "Ingresa la referencia o comprobante del pago." };
    }

    if (shippingMethod === "agency") {
      if (!address && shippingAgency) {
        // The agency option doesn't require a street address.
      }
      if (!shippingAgency) {
        return { status: "error", message: "Selecciona la agencia MRW." };
      }
    } else if (!municipality || !address || !shippingReference) {
      return { status: "error", message: "Completa municipio, dirección y referencia de ubicación." };
    }
  } else if (paymentMethod !== "card") {
    return { status: "error", message: "En Estados Unidos usa el pago seguro con tarjeta." };
  }

  if (region === "VE" && !bcvUsdRate && ["pagomovil", "transferencia"].includes(paymentMethod)) {
    return { status: "error", message: "La tasa BCV no está disponible. Intenta más tarde u otro método de pago." };
  }

  // Card payments carry no manual reference.
  if (region === "VE" && !isValidPaymentReference(paymentMethod, paymentReference)) {
    const messages: Record<string, string> = {
      pagomovil: "Ingresa una referencia de pago móvil válida de 6 a 20 dígitos.",
      transferencia: "Ingresa una referencia bancaria válida de 6 a 20 dígitos.",
      binance: "Ingresa un ID o referencia Binance válido de 6 a 20 caracteres.",
      zelle: "Ingresa un comprobante Zelle válido de al menos 6 caracteres.",
    };
    return { status: "error", message: messages[paymentMethod] ?? "Ingresa una referencia de pago válida." };
  }

  let order;
  try {
    const amountUsd = quantity * PRODUCT.priceUsd;
    const amountVes = bcvUsdRate ? amountUsd * bcvUsdRate : undefined;
    const shippingAddressForOrder = region === "VE" && shippingMethod === "agency"
      ? `Retiro MRW: ${shippingAgency}`
      : address;

    order = await createOrder({
      name,
      email,
      country: region === "VE" ? "Venezuela" : country,
      address: shippingAddressForOrder,
      city: city || state,
      postalCode: postalCode === "N/A" ? "" : postalCode,
      paymentMethod,
      quantity,
      userId,
      status: region === "VE" ? "pending_verification" : "reserved",
      paymentReference: region === "VE" ? paymentReference : undefined,
      bcvUsdRate: region === "VE" ? bcvUsdRate ?? undefined : undefined,
      amountVes: region === "VE" ? amountVes : undefined,
      shippingMethod,
      shippingAgency: region === "VE" ? shippingAgency : undefined,
      shippingState: region === "VE" ? state : undefined,
      shippingMunicipality: region === "VE" ? municipality : undefined,
      shippingAddress: region === "VE" ? shippingAddressForOrder : undefined,
      shippingReference: region === "VE" ? shippingReference : undefined,
      nationalId: region === "VE" ? nationalId : undefined,
      phone: region === "VE" ? phone : undefined,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "SOLD_OUT") {
      return { status: "error", message: "Este lanzamiento está agotado." };
    }
    if (error instanceof Error && error.message === "TOO_MANY_PENDING") {
      return { status: "error", message: "Ya tienes pagos en verificación. Espera a que los revisemos." };
    }
    return { status: "error", message: "Algo salió mal. Por favor intenta de nuevo." };
  }

    if (region === "VE") {
      revalidatePath("/");
      redirect(`/order/${order.id}?payment=pending`);
    } 

    // Create a checkout session for the order
    let checkoutUrl: string;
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
      checkoutUrl = session.url;
    } catch (error) {
      // Stripe masks keys in its messages, so this is safe to log.
      const detail = error as { type?: string; code?: string; message?: string };
      console.error("[stripe] could not start checkout", detail.type ?? "", detail.code ?? "", detail.message ?? error);
      // Release the units now so retries don't pile up reservations.
      await updateOrderStatus(order.id, "cancelled");
      return {
        status: "error" as const,
        message: "El pago no pudo ser iniciado. Por favor intenta de nuevo.",
      };
    }

    revalidatePath("/");
    redirect(checkoutUrl);
  });
}

// --- Admin ---

async function closeOrder(formData: FormData, status: "paid" | "cancelled") {
  await withSession(async (user) => {
    if (!user || user.role !== "admin") return;

    const id = String(formData.get("id") ?? "");
    if (id) {
      try {
        await updateOrderStatus(id, status);
      } catch (error) {
        // Already closed (double click, another tab): just refresh the panel.
        if (!(error instanceof Error && error.message === "INVALID_TRANSITION")) throw error;
      }
    }

    revalidatePath("/admin");
  });
}

export async function markOrderPaid(formData: FormData): Promise<void> {
  await closeOrder(formData, "paid");
}

export async function rejectOrder(formData: FormData): Promise<void> {
  await closeOrder(formData, "cancelled");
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
