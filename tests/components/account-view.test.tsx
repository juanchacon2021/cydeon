import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AccountView, stepOf, type AccountOrder } from "@/components/account-view";

vi.mock("@/lib/actions", () => ({ updateProfile: vi.fn() }));

const base = { createdAt: new Date("2026-12-20T12:00:00Z"), quantity: 1, amountUsd: 49.99 };
const orders: AccountOrder[] = [
  { ...base, id: "o1", status: "paid", units: [{ number: 2 }] },
  { ...base, id: "o2", status: "reserved", units: [{ number: 7 }] },
  { ...base, id: "o3", status: "cancelled", units: [] },
];
const user = { name: "Esteban Salazar", email: "e@example.com" };

describe("AccountView", () => {
  it("shows the owned numbers, totals and the pay button only for open orders", () => {
    const html = renderToStaticMarkup(<AccountView user={user} orders={orders} />);
    expect(html).toContain("#002");
    expect(html).toContain("#007");
    expect(html).toContain("Total pagado");
    expect(html).toContain("/api/orders/o2/pay");
    expect(html).not.toContain("/api/orders/o1/pay");
    expect(html).toContain("Pedidos anteriores (1)");
  });

  it("shows an invitation when there are no pieces", () => {
    const html = renderToStaticMarkup(<AccountView user={user} orders={[]} />);
    expect(html).toContain("Aún no tienes piezas");
    expect(html).toContain("/checkout");
  });

  it("maps statuses to progress steps", () => {
    expect([stepOf("reserved"), stepOf("pending_verification"), stepOf("paid")]).toEqual([0, 1, 2]);
  });
});
