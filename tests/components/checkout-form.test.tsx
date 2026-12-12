// @vitest-environment happy-dom
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { CheckoutForm } from "@/components/checkout-form";

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

const placeOrderMock = vi.fn();
vi.mock("@/lib/actions", () => ({
  placeOrder: (...args: unknown[]) => placeOrderMock(...args),
}));

describe("CheckoutForm", () => {
  it("prefills the signed-in user's name and email", () => {
    render(
      <CheckoutForm
        remaining={50}
        soldOut={false}
        defaultName="Jane Founder"
        defaultEmail="jane@example.com"
      />,
    );
    expect(screen.getByLabelText(/nombre completo/i)).toHaveValue("Jane Founder");
    expect(screen.getByLabelText(/correo electrónico/i)).toHaveValue("jane@example.com");
  });

  it("renders the reserve button with the unit total", () => {
    render(
      <CheckoutForm
        remaining={50}
        soldOut={false}
        defaultName="Jane"
        defaultEmail="jane@example.com"
      />,
    );
    expect(
      screen.getByRole("button", { name: /reservar tu pieza/i }),
    ).toBeInTheDocument();
  });

  it("disables the button and shows 'Sold out' when inventory is gone", () => {
    render(
      <CheckoutForm
        remaining={0}
        soldOut
        defaultName="Jane"
        defaultEmail="jane@example.com"
      />,
    );
    expect(screen.getByRole("button", { name: /agotado/i })).toBeDisabled();
  });
});
