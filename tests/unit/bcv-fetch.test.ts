import { describe, it, expect, beforeAll, afterAll } from "vitest";
import https from "node:https";
import type { AddressInfo } from "node:net";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fetchHtml } from "@/lib/bcv-fetch";

// Test-only certificates: root -> intermediate -> leaf. The server sends the
// leaf alone, exactly like www.bcv.org.ve, so the chain is incomplete.
const dir = path.join(process.cwd(), "tests", "fixtures", "tls");
const read = (name: string) => readFileSync(path.join(dir, name), "utf8");

let server: https.Server;
let url: string;

beforeAll(async () => {
  server = https.createServer({ key: read("leaf.key"), cert: read("leaf.pem") }, (req, res) => {
    if (req.url === "/moved") {
      res.writeHead(302, { Location: "/final" }).end();
    } else {
      res.writeHead(200, { "Content-Type": "text/html" }).end(req.url === "/final" ? "redirected" : "<strong>939,91</strong>");
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  url = `https://localhost:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

describe("fetchHtml", () => {
  it("fails when the intermediate certificate is missing", async () => {
    await expect(fetchHtml(url, { ca: [read("root.pem")] })).rejects.toMatchObject({
      code: "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
    });
  });

  it("works once the intermediate certificate is added", async () => {
    const page = await fetchHtml(url, { ca: [read("root.pem"), read("intermediate.pem")] });
    expect(page.status).toBe(200);
    expect(page.body).toContain("939,91");
  });

  it("still rejects a certificate it does not trust", async () => {
    await expect(fetchHtml(url, { ca: [read("intermediate.pem").replace(/A/g, "B")] })).rejects.toThrow();
    await expect(fetchHtml(url, { ca: [] })).rejects.toThrow();
  });

  it("follows a redirect on the same site", async () => {
    const page = await fetchHtml(`${url}/moved`, { ca: [read("root.pem"), read("intermediate.pem")] });
    expect(page.body).toBe("redirected");
  });
});
