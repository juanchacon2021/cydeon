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
	{
		name: "TikTok",
		href: "#",
		icon: (
			<svg viewBox="0 0 24 24" fill="currentColor">
				<path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.9 2.9 0 0 1 .88.13V9.4a6.32 6.32 0 0 0-1-.05A6.34 6.34 0 0 0 3 15.69a6.34 6.34 0 0 0 10.86 4.43 6.33 6.33 0 0 0 1.9-4.5V8.76a8.26 8.26 0 0 0 4.83 1.56V6.87a4.83 4.83 0 0 1-1-.18z" />
			</svg>
		),
	},
	{
		name: "WhatsApp",
		href: "#",
		icon: (
			<svg viewBox="0 0 24 24" fill="currentColor">
				<path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
			</svg>
		),
	},
];

export function SiteFooter() {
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
						© 2025 CYDEON. ALL RIGHTS RESERVED.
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
