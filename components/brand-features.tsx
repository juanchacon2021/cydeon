import { Diamond, Globe, LockKeyhole, ShieldCheck } from "lucide-react";

const FEATURES = [
	{
		icon: Diamond,
		title: "Calidad premium",
		description: "Materiales seleccionados cuidadosamente.",
	},
	{
		icon: ShieldCheck,
		title: "Exclusividad",
		description: "Ediciones limitadas que nunca vuelven.",
	},
	{
		icon: Globe,
		title: "Envíos globales",
		description: "Envíos a cualquier parte del mundo.",
	},
	{
		icon: LockKeyhole,
		title: "Acceso seguro",
		description: "Acceso exclusivo a futuros lanzamientos.",
	},
];

export function BrandFeatures() {
	return (
		<ul>
			{FEATURES.map((feature, index) => (
				<li
					key={feature.title}
					className={`flex gap-4 py-5 ${
						index !== 0 ? "border-t border-goldhair" : ""
					}`}
				>
					<span className="mt-0.5 shrink-0 text-gold">
						<feature.icon size={24} strokeWidth={1.25} />
					</span>
					<div>
						<h4 className="text-[13px] uppercase tracking-[0.14em] text-gold">
							{feature.title}
						</h4>
						<p className="mt-1.5 text-[14px] leading-relaxed text-gray">
							{feature.description}
						</p>
					</div>
				</li>
			))}
		</ul>
	);
}
