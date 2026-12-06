import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

type LegalPage = { title: string; sections: { heading: string; body: string }[] };

const PAGES: Record<string, LegalPage> = {
  "shipping-returns": {
    title: "Shipping & Returns",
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
    ],
  },
  "privacy-policy": {
    title: "Privacy Policy",
    sections: [
      {
        heading: "What we collect",
        body: "We collect the information you provide at checkout and through the newsletter: your name, email address and shipping details. We use this only to fulfil your order and keep you informed.",
      },
      {
        heading: "How we use it",
        body: "Your information is used to process orders, send order updates, and — only if you opt in — to share news about future drops.",
      },
      {
        heading: "We never sell your data",
        body: "We do not sell, rent or share your personal information with third parties for their own marketing.",
      },
    ],
  },
  "terms-conditions": {
    title: "Terms & Conditions",
    sections: [
      {
        heading: "Limited edition",
        body: "CYDEON products are produced in strictly limited quantities. Availability is first come, first served and subject to change.",
      },
      {
        heading: "Payments",
        body: "Prices are shown in USD. Payment is collected securely through our payment provider at checkout.",
      },
      {
        heading: "Intellectual property",
        body: "All brand marks, designs and content on this site are the property of CYDEON and may not be reproduced without permission.",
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
  return { title: `${PAGES[slug]?.title ?? "Legal"} — CYDEON` };
}

export default async function LegalPage({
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
        ← Back to CYDEON
      </Link>
      <h1 className="mt-6 font-serif text-4xl font-medium text-cream">
        {page.title}
      </h1>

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
