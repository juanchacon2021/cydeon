// Fetches a page over HTTPS while trusting one extra, public certificate.
//
// www.bcv.org.ve sends its own certificate without the intermediate one, so
// Node fails with UNABLE_TO_VERIFY_LEAF_SIGNATURE (browsers repair this on
// their own). We add that public intermediate certificate to the normal list
// of trusted roots. Verification stays ON: this never disables TLS checks.

import https from "node:https";
import tls from "node:tls";
import { readFileSync } from "node:fs";
import path from "node:path";

export type FetchedPage = { status: number; body: string };

/** Extra certificate(s): BCV_CA_PEM variable first, then certs/bcv-intermediate.pem. */
export function loadExtraCa(): string[] {
  const fromEnv = process.env.BCV_CA_PEM?.trim();
  if (fromEnv) return [fromEnv.replace(/\\n/g, "\n")];
  try {
    return [readFileSync(path.join(process.cwd(), "certs", "bcv-intermediate.pem"), "utf8")];
  } catch {
    return [];
  }
}

export function fetchHtml(
  url: string,
  options: { ca?: string[]; timeoutMs?: number; redirects?: number } = {},
): Promise<FetchedPage> {
  const { timeoutMs = 8000, redirects = 2 } = options;
  const ca = options.ca ?? [...tls.rootCertificates, ...loadExtraCa()];

  return new Promise((resolve, reject) => {
    const request = https.get(
      url,
      {
        ca,
        timeout: timeoutMs,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; CYDEON-Store/1.0)",
          Accept: "text/html",
        },
      },
      (response) => {
        const status = response.statusCode ?? 0;
        const location = response.headers.location;
        if (status >= 300 && status < 400 && location && redirects > 0) {
          response.resume();
          const next = new URL(location, url);
          if (next.protocol !== "https:") return reject(new Error("redirect to non-https"));
          return fetchHtml(next.toString(), { ...options, ca, redirects: redirects - 1 }).then(resolve, reject);
        }

        const chunks: Buffer[] = [];
        let size = 0;
        response.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > 3_000_000) return request.destroy(new Error("response too large"));
          chunks.push(chunk);
        });
        response.on("end", () => resolve({ status, body: Buffer.concat(chunks).toString("utf8") }));
        response.on("error", reject);
      },
    );
    request.on("timeout", () => request.destroy(new Error("timeout")));
    request.on("error", reject);
  });
}
