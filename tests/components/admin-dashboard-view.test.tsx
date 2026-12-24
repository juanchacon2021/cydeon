// @vitest-environment happy-dom
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AdminDashboardView } from "@/components/admin-dashboard-view";

const markOrderPaidMock = vi.fn();
const rejectOrderMock = vi.fn();
vi.mock("@/lib/actions", () => ({
  markOrderPaid: (...args: unknown[]) => markOrderPaidMock(...args),
  rejectOrder: (...args: unknown[]) => rejectOrderMock(...args),
}));

const inventory = { remaining: 98, sold: 2, total: 100 };
const baseOrderFields = {
  amountVes: null,
  paymentMethod: "card",
  paymentReference: null,
  country: "United States",
  address: "123 Test Ave",
  city: "Miami",
  postalCode: "33101",
  shippingMethod: null,
  shippingAgency: null,
  shippingState: null,
  shippingMunicipality: null,
  shippingAddress: null,
  shippingReference: null,
  nationalId: null,
  phone: null,
  userId: "u1",
  paidAt: null,
};
const orders = [
  {
    ...baseOrderFields,
    id: "o1",
    number: 1,
    name: "Alice",
    email: "alice@example.com",
    quantity: 1,
    amountUsd: 49.99,
    status: "reserved",
    createdAt: "2026-12-01T00:00:00.000Z",
  },
  {
    ...baseOrderFields,
    id: "o2",
    number: 2,
    name: "Bob",
    email: "bob@example.com",
    quantity: 2,
    amountUsd: 498,
    status: "paid",
    createdAt: "2026-12-02T00:00:00.000Z",
    paidAt: "2026-12-02T12:00:00.000Z",
    userId: null,
  },
];
const subscribers = [{ id: "s1", email: "sub@example.com", createdAt: "2026-12-01T00:00:00.000Z" }];
const users = [
  {
    id: "u1",
    name: "Alice",
    email: "alice@example.com",
    role: "customer",
    orderCount: 1,
    units: 1,
    totalSpent: 49.99,
    createdAt: "2026-12-01T00:00:00.000Z",
    provider: "credentials",
    emailVerified: true,
    phone: "+58 412-1234567",
    orders: [],
  },
];
const sales = [{ date: "2026-12-01", count: 1, revenue: 49.99 }];

function renderDashboard() {
  return render(
    <AdminDashboardView
      inventory={inventory}
      orders={orders}
      subscribers={subscribers}
      users={users}
      sales={sales}
    />,
  );
}

describe("AdminDashboardView", () => {
  it("shows summary cards and the sales chart", () => {
    renderDashboard();
    expect(screen.getByText(/panel/i)).toBeInTheDocument();
    expect(screen.getByText("98 / 100")).toBeInTheDocument();
    expect(screen.getByText(/Pedidos \(2\)/)).toBeInTheDocument();
  });

  it("starts on the Orders tab", () => {
    renderDashboard();
    expect(screen.getByText("#001")).toBeInTheDocument();
  });

  it("switches to the Customers tab", async () => {
    renderDashboard();
    await userEvent.click(screen.getByRole("button", { name: /clientes/i }));
    expect(screen.getByText("Gastado")).toBeInTheDocument();
  });

  it("switches to the Subscribers tab", async () => {
    renderDashboard();
    await userEvent.click(screen.getByRole("button", { name: /suscriptores/i }));
    expect(screen.getByText("sub@example.com")).toBeInTheDocument();
  });

  it("opens a confirmation modal when marking an order paid", async () => {
    renderDashboard();
    await userEvent.click(screen.getByRole("button", { name: /marcar pagado/i }));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByRole("heading", { name: /confirmar pago/i })).toBeInTheDocument();
    expect(within(dialog).getByText("Alice")).toBeInTheDocument();
  });

  it("closes the confirmation modal on cancel", async () => {
    renderDashboard();
    await userEvent.click(screen.getByRole("button", { name: /marcar pagado/i }));
    await userEvent.click(screen.getByRole("button", { name: /cancelar/i }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("offers reject only for manual payments awaiting verification", async () => {
    render(
      <AdminDashboardView
        inventory={inventory}
        orders={[orders[0], { ...orders[0], id: "o3", number: 3, status: "pending_verification" }]}
        subscribers={subscribers}
        users={users}
        sales={sales}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: /rechazar/i }));

    expect(within(screen.getByRole("dialog")).getByText("#003")).toBeInTheDocument();
  });

  it("links the customer's phone to WhatsApp from the order detail", async () => {
    render(
      <AdminDashboardView
        inventory={inventory}
        orders={[{ ...orders[0], id: "o9", name: "Esteban Salazar", phone: "0412-0754296", status: "pending_verification" }]}
        subscribers={subscribers}
        users={users}
        sales={sales}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: /ver detalle/i }));

    const link = within(screen.getByRole("dialog")).getByRole("link", { name: /whatsapp/i });
    const url = new URL(link.getAttribute("href") ?? "");
    expect(url.origin + url.pathname).toBe("https://wa.me/584120754296");
    expect(url.searchParams.get("text")).toContain("Esteban");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("filters orders by search text and status", async () => {
    renderDashboard();
    await userEvent.type(screen.getByRole("textbox", { name: /buscar pedidos/i }), "bob");
    expect(screen.queryByText("alice@example.com")).not.toBeInTheDocument();
    expect(screen.getByText("bob@example.com")).toBeInTheDocument();
    await userEvent.clear(screen.getByRole("textbox", { name: /buscar pedidos/i }));
    await userEvent.click(screen.getByRole("button", { name: /^pagados$/i }));
    expect(screen.queryByText("alice@example.com")).not.toBeInTheDocument();
  });

  it("switches the sales chart to revenue", async () => {
    renderDashboard();
    await userEvent.click(screen.getByRole("button", { name: /ingresos/i }));
    expect(screen.getByRole("button", { name: /ingresos/i })).toHaveAttribute("aria-pressed", "true");
  });

  it("keeps admins out of the customer list and counts", async () => {
    render(
      <AdminDashboardView
        inventory={inventory}
        orders={orders}
        subscribers={subscribers}
        users={[...users, { ...users[0], id: "u9", name: "Jefe Admin", email: "boss@example.com", role: "admin" }]}
        sales={sales}
      />,
    );
    expect(screen.getByRole("button", { name: /clientes \(1\)/i })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /clientes/i }));
    expect(screen.queryByText("Jefe Admin")).not.toBeInTheDocument();
  });
});
