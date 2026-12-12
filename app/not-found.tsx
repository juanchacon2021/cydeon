import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-6 text-center">
      <p className="font-serif text-7xl font-medium text-gold-metal">404</p>
      <h1 className="mt-4 font-serif text-2xl font-medium tracking-wide text-cream">
        Página no encontrada
      </h1>
      <p className="mt-3 text-sm text-gray">
        La leyenda que buscas no existe — o nunca fue creada.
      </p>
      <Link
        href="/"
        className="btn btn-ghost mt-8 h-11 w-[180px] justify-center px-6 text-[11px]"
      >
        Volver a CYDEON
      </Link>
    </div>
  );
}
