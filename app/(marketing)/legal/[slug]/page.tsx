import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

type LegalPage = { title: string; updated: string; sections: { heading: string; body: string }[] };

const PAGES: Record<string, LegalPage> = {
  "shipping-returns": {
    title: "Envíos y devoluciones",
    updated: "2026-01-01",
    sections: [
      {
        heading: "Processing time",
        body: "Orders are processed within 1–3 business days. Each piece is numbered and inspected by hand before it ships.",
      },
      {
        heading: "Shipping",
        body: "We ship worldwide with tracked delivery. Once your order ships, you will receive a tracking number by email.",
      },
      {
        heading: "Returns",
        body: "Because each piece is numbered and part of a limited run, all sales are final. If your item arrives damaged, contact us within 7 days and we will make it right.",
      },
    ],
  },
  faq: {
    title: "FAQ",
    updated: "2026-01-01",
    sections: [
      {
        heading: "Is each cap really numbered?",
        body: "Yes. Every Phoenix Gold Founder Edition cap is individually numbered from 001/100 to 100/100. Your number is assigned in the order purchases are completed.",
      },
      {
        heading: "Will the Founder Edition be restocked?",
        body: "No. Once all 100 pieces are claimed, the drop is gone forever. There will never be a restock.",
      },
      {
        heading: "How do I know which number I got?",
        body: "Your number is shown on your order confirmation and in your account. It also appears on the certificate of authenticity.",
      },
      {
        heading: "Do I need an account to order?",
        body: "Yes. To reserve a piece you must create an account and verify your email address. This protects your claim to your number.",
      },
    ],
  },
  "privacy-policy": {
    title: "Privacy Policy",
    updated: "2026-01-01",
    sections: [
      {
        heading: "Who we are",
        body: "CYDEON (\"we\", \"us\") operates this website and is the data controller for the personal information described in this policy. You can contact us at contact@cydeon.com.",
      },
      {
        heading: "What we collect",
        body: "We collect the information you provide when you create an account, verify your email, place an order or join the newsletter: your name, email address and shipping details. If you sign in with Google, we receive your name, email address and profile picture from Google.",
      },
      {
        heading: "How we use it",
        body: "We use your information to create and secure your account, process and deliver orders, send order updates, prevent fraud, and — only if you opt in — to share news about future drops.",
      },
      {
        heading: "Cookies and consent",
        body: "We use a small number of essential cookies: a signed session cookie that keeps you logged in, and a cookie that records your cookie consent choice. We do not use advertising or third-party tracking cookies. You can accept or decline non-essential cookies via the banner shown on your first visit. See our Cookie Policy for details.",
      },
      {
        heading: "Third-party services",
        body: "We use trusted providers to run the site: Google for account sign-in, a payment provider to process payments, and an email provider to deliver messages. Each provider receives only the information it needs to perform its function and is required to keep it secure.",
      },
      {
        heading: "Data retention",
        body: "We keep order records for as long as needed to fulfil our legal, accounting and support obligations. Newsletter data is kept until you unsubscribe.",
      },
      {
        heading: "Your rights",
        body: "You may request access to, correction of, or deletion of your personal information, and withdraw your consent to marketing at any time. To exercise these rights, contact us at contact@cydeon.com.",
      },
      {
        heading: "We never sell your data",
        body: "We do not sell, rent or share your personal information with third parties for their own marketing.",
      },
    ],
  },
  "cookie-policy": {
    title: "Cookie Policy",
    updated: "2026-01-01",
    sections: [
      {
        heading: "What are cookies",
        body: "Cookies are small text files stored on your device when you visit a website. They let a site remember you between visits.",
      },
      {
        heading: "Essential cookies we use",
        body: "cydeon_session — a signed, httpOnly cookie that keeps you signed in to your account. cydeon_cookie_consent — records whether you accepted or declined cookies so we do not ask again.",
      },
      {
        heading: "Cookies we do NOT use",
        body: "We do not use advertising cookies, analytics cookies or any third-party tracking cookies. Your browsing is not tracked across other websites.",
      },
      {
        heading: "Managing cookies",
        body: "You can change your choice at any time by clearing cookies in your browser settings, which will show the consent banner again on your next visit.",
      },
    ],
  },
  "terms-conditions": {
    title: "Terms of Service",
    updated: "2026-01-01",
    sections: [
      {
        heading: "Acceptance of terms",
        body: "By accessing or using this website, you agree to these Terms of Service and our Privacy Policy. If you do not agree, please do not use the site.",
      },
      {
        heading: "Limited edition",
        body: "CYDEON products are produced in strictly limited quantities. Availability is first come, first served and subject to change. Numbers are assigned in the order purchases are completed and cannot be chosen.",
      },
      {
        heading: "Orders and payment",
        body: "Prices are shown in USD. Payment is collected securely through our payment provider at checkout. Placing an order reserves your piece; it is confirmed once payment is completed.",
      },
      {
        heading: "Returns and refunds",
        body: "All sales are final due to the limited, numbered nature of each piece. If an item arrives damaged, contact us within 7 days of delivery and we will repair or replace it where possible.",
      },
      {
        heading: "Intellectual property",
        body: "All brand marks, designs, imagery and content on this site are the property of CYDEON and may not be reproduced or used without prior written permission.",
      },
      {
        heading: "Limitation of liability",
        body: "To the maximum extent permitted by law, CYDEON is not liable for indirect or consequential damages arising from your use of the site or any product purchased through it.",
      },
      {
        heading: "Changes to these terms",
        body: "We may update these terms from time to time. Continued use of the site after changes are posted constitutes acceptance of the updated terms.",
      },
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(PAGES).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return { title: `${PAGES[slug]?.title ?? "Información legal"} — CYDEON` };
}

function LegalPageFallback() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-16 sm:px-10">
      <div className="h-3 w-32 animate-pulse rounded bg-goldhair" />
      <div className="mt-6 h-10 w-3/4 animate-pulse rounded bg-goldhair" />
      <div className="mt-12 space-y-8">
        <div className="h-24 animate-pulse rounded-xl bg-goldhair/50" />
        <div className="h-24 animate-pulse rounded-xl bg-goldhair/50" />
      </div>
    </div>
  );
}

async function LegalPageContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = PAGES[slug];
  if (!page) notFound();

  return (
    <div className="mx-auto max-w-2xl px-6 py-16 sm:px-10">
      <Link
        href="/"
        className="text-xs tracking-[0.1em] text-gray-soft transition-colors hover:text-gold-light"
      >
        ← Volver a CYDEON
      </Link>
      <h1 className="mt-6 font-serif text-4xl font-medium text-cream">
        {page.title}
      </h1>
      <p className="mt-2 text-xs uppercase tracking-[0.14em] text-gold-soft">
        Last updated {page.updated}
      </p>

      <div className="mt-10 space-y-10">
        {page.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="font-serif text-xl text-gold-light">
              {section.heading}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-gray">
              {section.body}
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}

export default function LegalPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<LegalPageFallback />}>
      <LegalPageContent params={params} />
    </Suspense>
  );
}
