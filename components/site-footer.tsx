import { cacheLife } from "next/cache";
import { Mail, MessageCircle } from "lucide-react";
import { PhoenixLogo } from "./phoenix-logo";

const COLUMNS = [
	{
		title: "TIENDA",
		links: [
			{ label: "Todos los productos", href: "/product/phoenix-gold" },
			{ label: "Edición limitada", href: "/product/phoenix-gold" },
			{ label: "Accesorios", href: "/#access" },
		],
	},
	{
		title: "EMPRESA",
		links: [
			{ label: "Nuestra historia", href: "/#our-story" },
			{ label: "Legado", href: "/#legacy" },
			{ label: "Acceso", href: "/#access" },
			{ label: "Contacto", href: "/#contact" },
		],
	},
	{
		title: "AYUDA",
		links: [
			{ label: "Envíos y devoluciones", href: "/legal/shipping-returns" },
			{ label: "Preguntas frecuentes", href: "/legal/faq" },
			{ label: "Privacidad", href: "/legal/privacy-policy" },
			{ label: "Política de cookies", href: "/legal/cookie-policy" },
			{ label: "Términos y condiciones", href: "/legal/terms-conditions" },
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
							Nacidos para dejar un legado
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
								aria-label="Correo electrónico"
								className="text-gold-soft transition-colors hover:text-gold-light"
							>
								<Mail size={18} strokeWidth={1.4} />
							</a>
							<a
								href="https://wa.me/584120754604"
								target="_blank"
								rel="noopener noreferrer"
								aria-label="WhatsApp"
								className="text-gold-soft transition-colors hover:text-gold-light"
							>
								<MessageCircle size={18} strokeWidth={1.4} />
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

				<div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-goldhair pt-8 sm:flex-row">
					<div>
						<p className="text-[13px] text-cream">
							¿Dudas? Contáctanos con soporte técnico.
						</p>
						<p className="mt-1 text-[12px] text-gray-soft">
							Atención humana por WhatsApp
						</p>
					</div>
					<a
						href="https://wa.me/584121608604"
						target="_blank"
						rel="noopener noreferrer"
						className="btn btn-ghost h-10 gap-2 px-5 text-[11px]"
					>
						<MessageCircle size={16} strokeWidth={1.5} />
						Abrir WhatsApp
					</a>
				</div>

				<div className="mt-14 border-t border-goldhair pt-6">
					<p className="text-center text-[12px] tracking-[0.18em] text-gold-soft">
						© {copyrightYear} CYDEON. TODOS LOS DERECHOS RESERVADOS.
						<a
							href="https://wa.me/584120754296"
							target="_blank"
							rel="noopener noreferrer"
							className="ml-3 text-gold-soft transition-colors hover:text-gold-light"
						>
							DESARROLLADO POR JUAN CHACÓN
						</a>
					</p>
				</div>
			</div>
		</footer>
	);
}
