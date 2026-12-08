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
    expect(screen.getByRole("heading", { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
  });

  it("renders the register form with the extra fields", () => {
    render(<AuthForm mode="register" />);
    expect(screen.getByRole("heading", { name: /create account/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/confirm password/i)).toBeInTheDocument();
  });

  it("shows a resend-verification link on the login form", () => {
    render(<AuthForm mode="login" />);
    expect(screen.getByRole("link", { name: /resend it/i })).toHaveAttribute(
      "href",
      "/verify-email",
    );
  });

  it("shows a success banner when ?verified=success", () => {
    searchParams.set("verified", "success");
    render(<AuthForm mode="login" />);
    expect(screen.getByText(/email verified successfully/i)).toBeInTheDocument();
  });

  it("shows an error when the verification link is invalid", () => {
    searchParams.set("verified", "invalid");
    render(<AuthForm mode="login" />);
    expect(screen.getByText(/invalid or has expired/i)).toBeInTheDocument();
  });
});
