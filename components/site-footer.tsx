import { cacheLife } from "next/cache";
import { Mail } from "lucide-react";
import { PhoenixLogo } from "./phoenix-logo";

const COLUMNS = [
	{
		title: "SHOP",
		links: [
			{ label: "All Products", href: "/product/phoenix-gold" },
			{ label: "Limited Edition", href: "/product/phoenix-gold" },
			{ label: "Accessories", href: "/#access" },
		],
	},
	{
		title: "COMPANY",
		links: [
			{ label: "Our Story", href: "/#our-story" },
			{ label: "Legacy", href: "/#legacy" },
			{ label: "Access", href: "/#access" },
			{ label: "Contact", href: "/#contact" },
		],
	},
	{
		title: "SUPPORT",
		links: [
			{ label: "Shipping & Returns", href: "/legal/shipping-returns" },
			{ label: "FAQ", href: "/legal/faq" },
			{ label: "Privacy Policy", href: "/legal/privacy-policy" },
			{ label: "Cookie Policy", href: "/legal/cookie-policy" },
			{ label: "Terms & Conditions", href: "/legal/terms-conditions" },
		],
	},
];

const SOCIALS = [
	{
		name: "Instagram",
		href: "https://www.instagram.com/cydeonn/",
		icon: (
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				strokeWidth="1.5"
			>
				<rect x="3" y="3" width="18" height="18" rx="5" />
				<circle cx="12" cy="12" r="4" />
				<circle
					cx="17.2"
					cy="6.8"
					r="1"
					fill="currentColor"
					stroke="none"
				/>
			</svg>
		),
	},
];

async function getCopyrightYear() {
	"use cache";
	cacheLife("max");
	return new Date().getFullYear();
}

export async function SiteFooter() {
	const copyrightYear = await getCopyrightYear();

	return (
		<footer id="contact" className="border-t border-goldhair bg-black">
			<div className="mx-auto max-w-[1440px] px-6 pb-10 pt-16 sm:px-10 lg:px-16">
				<div className="grid gap-12 lg:grid-cols-[1.3fr_1fr_1fr_1fr_1.2fr]">
					{/* Identity */}
					<div>
						<PhoenixLogo width={84} height={84} />
						<p className="mt-4 text-[12px] uppercase tracking-[0.18em] text-gold-soft">
							Born to leave a legacy
						</p>
						<div className="mt-6 flex items-center gap-4">
							{SOCIALS.map((social) => (
								<a
									key={social.name}
									href={social.href}
									aria-label={social.name}
									className="text-gold-soft transition-colors hover:text-gold-light"
								>
									<span className="block h-[18px] w-[18px]">
										{social.icon}
									</span>
								</a>
							))}
							<a
								href="mailto:contact@cydeon.com"
								aria-label="Email"
								className="text-gold-soft transition-colors hover:text-gold-light"
							>
								<Mail size={18} strokeWidth={1.4} />
							</a>
						</div>
					</div>

					{/* Link columns */}
					{COLUMNS.map((column) => (
						<div key={column.title}>
							<h3 className="text-[13px] uppercase tracking-[0.14em] text-gold">
								{column.title}
							</h3>
							<ul className="mt-5 space-y-[9px]">
								{column.links.map((link) => (
									<li key={link.label}>
										<a
											href={link.href}
											className="text-[14px] text-gray transition-colors hover:text-gold-light"
										>
											{link.label}
										</a>
									</li>
								))}
							</ul>
						</div>
					))}

					{/* Institutional message */}
					<div className="relative lg:text-right">
						<p className="relative text-[15px] leading-[1.6] text-gray">
							Más que una marca.
							<br />
							Somos un movimiento.
							<br />
							Gracias por ser parte
							<br />
							del legado.
						</p>
						<span
							aria-hidden="true"
							className="pointer-events-none absolute -top-6 right-0 select-none font-serif text-7xl text-gold/[0.06]"
						>
							CD
						</span>
					</div>
				</div>

				<div className="mt-14 border-t border-goldhair pt-6">
					<p className="text-center text-[12px] tracking-[0.18em] text-gold-soft">
						© {copyrightYear} CYDEON. ALL RIGHTS RESERVED.
						<a
							href="https://wa.me/584120754296"
							target="_blank"
							rel="noopener noreferrer"
							className="ml-3 text-gold-soft transition-colors hover:text-gold-light"
						>
							DEVELOPED BY JUAN CHACÓN
						</a>
					</p>
				</div>
			</div>
		</footer>
	);
}
