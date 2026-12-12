// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { AuthForm } from "@/components/auth-form";

const searchParams = new URLSearchParams();
vi.mock("next/navigation", () => ({
  useSearchParams: () => searchParams,
}));

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

const loginMock = vi.fn();
const registerMock = vi.fn();
vi.mock("@/lib/actions", () => ({
  login: (...args: unknown[]) => loginMock(...args),
  register: (...args: unknown[]) => registerMock(...args),
}));

describe("AuthForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    searchParams.delete("verified");
    searchParams.delete("error");
    searchParams.delete("next");
  });

  it("renders the login form", () => {
    render(<AuthForm mode="login" />);
    expect(screen.getByRole("heading", { name: /iniciar sesión/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/correo electrónico/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/contraseña/i)).toBeInTheDocument();
  });

  it("renders the register form with the extra fields", () => {
    render(<AuthForm mode="register" />);
    expect(screen.getByRole("heading", { name: /crear cuenta/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/nombre completo/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/confirmar contraseña/i)).toBeInTheDocument();
  });

  it("shows a resend-verification link on the login form", () => {
    render(<AuthForm mode="login" />);
    expect(screen.getByRole("link", { name: /reenviarlo/i })).toHaveAttribute(
      "href",
      "/verify-email",
    );
  });

  it("shows a success banner when ?verified=success", () => {
    searchParams.set("verified", "success");
    render(<AuthForm mode="login" />);
    expect(screen.getByText(/correo verificado correctamente/i)).toBeInTheDocument();
  });

  it("shows an error when the verification link is invalid", () => {
    searchParams.set("verified", "invalid");
    render(<AuthForm mode="login" />);
    expect(screen.getByText(/no es válido o ha vencido/i)).toBeInTheDocument();
  });
});
