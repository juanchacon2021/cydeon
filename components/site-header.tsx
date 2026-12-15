"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LogOut, Menu, ShoppingBag, User, X } from "lucide-react";
import { PhoenixLogo } from "./phoenix-logo";

const NAV = [
	{ label: "INICIO", href: "#home", active: true },
	{ label: "NUESTRA HISTORIA", href: "#our-story", active: false },
	{ label: "LEGADO", href: "#legacy", active: false },
	{ label: "COLECCIÓN", href: "#collection", active: false },
	{ label: "ACCESO", href: "#access", active: false },
	{ label: "CONTACTO", href: "#contact", active: false },
];

type SessionUser = { name: string; email: string; role: string };

export function SiteHeader({
	initialUser = null,
	loading = false,
}: {
	initialUser?: SessionUser | null;
	loading?: boolean;
}) {
	const [open, setOpen] = useState(false);
	const [user, setUser] = useState<SessionUser | null>(initialUser);

	useEffect(() => {
		let active = true;
		fetch("/api/auth/session", { cache: "no-store" })
			.then((res) => (res.ok ? res.json() : null))
			.then((data) => {
				if (active && data?.user) setUser(data.user);
			})
			.catch(() => {
				// keep signed-out state on failure
			});
		return () => {
			active = false;
		};
	}, []);

	const firstName = user?.name?.split(" ")[0] ?? "";
	const accountHref = user?.role === "admin" ? "/admin" : "/account";

	return (
		<header className="sticky top-0 z-50 border-b border-goldhair bg-black/95 backdrop-blur-sm">
			<div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between gap-6 px-6 sm:px-10 lg:px-16">
				{/* Logo */}
				<Link href="/" aria-label="CYDEON — inicio" className="shrink-0">
					<PhoenixLogo width={64} height={64} priority />
				</Link>

				{/* Desktop nav */}
				<nav className="hidden items-center gap-8 lg:flex xl:gap-9">
					{NAV.map((item) => (
						<a
							key={item.label}
							href={item.href}
							className={`group relative text-[12px] tracking-[0.11em] transition-colors duration-200 ${
								item.active
									? "text-gold-light"
									: "text-mist hover:text-gold-light"
							}`}
						>
							{item.label}
							<span
								className={`absolute -bottom-2 left-0 h-px w-full bg-gold transition-transform duration-300 ${
									item.active
										? "scale-x-100"
										: "origin-left scale-x-0 group-hover:scale-x-100"
								}`}
							/>
						</a>
					))}
				</nav>

				{/* Actions */}
				<div className="flex items-center gap-4 sm:gap-5">
					{loading ? (
						<div className="hidden h-9 w-36 md:block" aria-label="Cargando sesión" />
					) : user ? (
						<>
							<Link
								href={accountHref}
								className="hidden items-center gap-2 text-[12px] tracking-[0.1em] text-mist transition-colors hover:text-gold-light md:flex"
							>
								<User size={16} strokeWidth={1.4} />
								<span>Hola, {firstName}</span>
							</Link>
							<form
								action="/api/auth/logout"
								method="POST"
								className="hidden xl:block"
							>
								<button
									type="submit"
									className="btn btn-ghost h-9 px-5 text-[12px]"
								>
									Cerrar sesión
								</button>
							</form>
						</>
					) : (
						<>
							<Link
								href="/login"
								className="hidden text-[12px] tracking-[0.1em] text-mist transition-colors hover:text-gold-light md:inline-flex"
							>
								Iniciar sesión
							</Link>
							<a
								href="#access"
								className="btn btn-ghost hidden h-9 px-5 text-[12px] xl:inline-flex"
							>
								Únete al legado
							</a>
						</>
					)}

					<Link
						href="/product/phoenix-gold"
						aria-label="Ver la colección"
						className="flex items-center gap-1.5 text-gold-soft transition-colors hover:text-gold-light"
					>
						<ShoppingBag size={19} strokeWidth={1.4} />
					</Link>

					<button
						type="button"
						aria-label="Abrir o cerrar el menú"
						onClick={() => setOpen((v) => !v)}
						className="text-gold-soft transition-colors hover:text-gold-light lg:hidden"
					>
						{open ? (
							<X size={22} strokeWidth={1.4} />
						) : (
							<Menu size={22} strokeWidth={1.4} />
						)}
					</button>
				</div>
			</div>

			{/* Mobile menu */}
			{open && (
				<nav className="border-t border-goldhair bg-black px-6 py-6 lg:hidden">
					<div className="flex flex-col gap-5">
						{NAV.map((item) => (
							<a
								key={item.label}
								href={item.href}
								onClick={() => setOpen(false)}
								className={`text-sm tracking-[0.12em] ${
									item.active ? "text-gold-light" : "text-mist"
								}`}
							>
								{item.label}
							</a>
						))}
						{loading ? null : user ? (
							<>
								<Link
									href={accountHref}
									onClick={() => setOpen(false)}
									className="text-sm tracking-[0.12em] text-mist"
								>
									{user.role === "admin" ? "Panel administrativo" : "Mi cuenta"}
								</Link>
								<form action="/api/auth/logout" method="POST">
									<button
										type="submit"
										className="btn btn-ghost h-10 w-full justify-center px-5 text-[11px]"
									>
										<LogOut size={15} strokeWidth={1.5} />
										Cerrar sesión
									</button>
								</form>
							</>
						) : (
							<>
								<Link
									href="/login"
									onClick={() => setOpen(false)}
									className="text-sm tracking-[0.12em] text-mist"
								>
									Iniciar sesión
								</Link>
								<a
									href="#access"
									onClick={() => setOpen(false)}
									className="btn btn-ghost h-10 justify-center px-5 text-[11px]"
								>
									Únete al legado
								</a>
							</>
						)}
					</div>
				</nav>
			)}
		</header>
	);
}
