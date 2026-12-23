import { describe, it, expect } from "vitest";
import { escapeHtml, verificationEmail } from "@/lib/email-templates";

const url = "https://cydeonofficial.com/api/auth/verify-email?token=abc123";

describe("verificationEmail", () => {
  it("greets by first name and links to the verification URL", () => {
    const mail = verificationEmail({ name: "Esteban Salazar", url, siteUrl: "https://cydeonofficial.com" });
    expect(mail.subject).toBe("Verifica tu cuenta de CYDEON");
    expect(mail.html).toContain("Hola, Esteban");
    expect(mail.html).toContain(`href="${url}"`);
    expect(mail.text).toContain(url);
  });

  it("works without a name", () => {
    const mail = verificationEmail({ url, siteUrl: "https://cydeonofficial.com" });
    expect(mail.html).toContain("Hola, bienvenido");
    expect(mail.text).toContain("Hola, bienvenido a CYDEON");
  });

  it("escapes anything that could inject markup", () => {
    const mail = verificationEmail({ name: `<script>alert(1)</script>`, url: `${url}"onmouseover="x`, siteUrl: "https://cydeonofficial.com" });
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).not.toContain(`"onmouseover="x`);
    expect(escapeHtml(`a&b<"'`)).toBe("a&amp;b&lt;&quot;&#39;");
  });

  it("loads no remote resources", () => {
    const mail = verificationEmail({ name: "Ana", url, siteUrl: "https://cydeonofficial.com" });
    expect(mail.html).not.toMatch(/<img|<link|@import|url\(/i);
  });
});
