// @vitest-environment happy-dom
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AdminDashboardView } from "@/components/admin-dashboard-view";

const markOrderPaidMock = vi.fn();
vi.mock("@/lib/actions", () => ({
  markOrderPaid: (...args: unknown[]) => markOrderPaidMock(...args),
}));

const inventory = { remaining: 98, sold: 2, total: 100 };
const orders = [
  {
    id: "o1",
    number: 1,
    name: "Alice",
    email: "alice@example.com",
    quantity: 1,
    amountUsd: 249,
    status: "reserved",
    createdAt: "2026-12-01T00:00:00.000Z",
  },
  {
    id: "o2",
    number: 2,
    name: "Bob",
    email: "bob@example.com",
    quantity: 2,
    amountUsd: 498,
    status: "paid",
    createdAt: "2026-12-02T00:00:00.000Z",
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
    totalSpent: 249,
    createdAt: "2026-12-01T00:00:00.000Z",
  },
];
const sales = [{ date: "2026-12-01", count: 1, revenue: 249 }];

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
    expect(screen.getByText(/dashboard/i)).toBeInTheDocument();
    expect(screen.getByText("98 / 100")).toBeInTheDocument();
    expect(screen.getByText("Orders")).toBeInTheDocument();
  });

  it("starts on the Orders tab", () => {
    renderDashboard();
    expect(screen.getByText("#001")).toBeInTheDocument();
  });

  it("switches to the Customers tab", async () => {
    renderDashboard();
    await userEvent.click(screen.getByRole("button", { name: /customers/i }));
    // "Spent" is a Customers-table-only header.
    expect(screen.getByText("Spent")).toBeInTheDocument();
  });

  it("switches to the Subscribers tab", async () => {
    renderDashboard();
    await userEvent.click(screen.getByRole("button", { name: /subscribers/i }));
    expect(screen.getByText("sub@example.com")).toBeInTheDocument();
  });

  it("opens a confirmation modal when marking an order paid", async () => {
    renderDashboard();
    await userEvent.click(screen.getByRole("button", { name: /mark paid/i }));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText(/confirm payment/i)).toBeInTheDocument();
    expect(within(dialog).getByText("Alice")).toBeInTheDocument();
  });

  it("closes the confirmation modal on cancel", async () => {
    renderDashboard();
    await userEvent.click(screen.getByRole("button", { name: /mark paid/i }));
    await userEvent.click(screen.getByRole("button", { name: /cancel/i }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
