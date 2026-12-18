// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { IdleLogout } from "@/components/idle-logout";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

const assignMock = vi.fn();
let session: unknown = { name: "Ana", email: "ana@example.com", role: "customer" };
const fetchMock = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
  assignMock.mockReset();
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (url: string) =>
    url.includes("/session") ? new Response(JSON.stringify(session)) : new Response(null, { status: 303 }),
  );
  vi.stubGlobal("fetch", fetchMock);
  Object.defineProperty(window, "location", { value: { assign: assignMock }, writable: true });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const advance = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

describe("IdleLogout", () => {
  it("warns at 4:30 and signs out at 5:00 of inactivity", async () => {
    render(<IdleLogout />);
    await advance(1000);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();

    await advance(4 * 60 * 1000 + 30 * 1000);
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    expect(assignMock).not.toHaveBeenCalled();

    await advance(31 * 1000);
    expect(fetchMock).toHaveBeenCalledWith("/api/auth/logout", expect.objectContaining({ method: "POST" }));
    expect(assignMock).toHaveBeenCalledWith("/login?reason=idle");
  });

  it("activity resets the countdown", async () => {
    render(<IdleLogout />);
    await advance(4 * 60 * 1000);
    await act(async () => { window.dispatchEvent(new Event("keydown")); });
    await advance(2 * 60 * 1000);
    expect(assignMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("the button keeps the session alive", async () => {
    render(<IdleLogout />);
    await advance(1000); await advance(4 * 60 * 1000 + 40 * 1000);
    await act(async () => { screen.getByRole("button", { name: /seguir conectado/i }).click(); });
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    await advance(60 * 1000);
    expect(assignMock).not.toHaveBeenCalled();
  });

  it("does nothing for visitors who are not signed in", async () => {
    session = null;
    render(<IdleLogout />);
    await advance(10 * 60 * 1000);
    expect(assignMock).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalledWith("/api/auth/logout", expect.anything());
    session = { name: "Ana", email: "ana@example.com", role: "customer" };
  });
});
