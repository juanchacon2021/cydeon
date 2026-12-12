import { getInventory } from "@/lib/orders";
import { PRODUCT } from "@/lib/config";
import { CountUp } from "./count-up";

/**
 * Live counter plaque. Reads real inventory from the database at request time
 * (streamed via Suspense), so it reflects every confirmed order.
 */
export async function InventoryCounter() {
  const inventory = await getInventory();

  return (
    <div className="relative w-full max-w-[500px] border border-goldline bg-black/60 px-8 py-8 text-center backdrop-blur-sm">
      <p className="text-[12px] uppercase tracking-[0.24em] text-gold-soft">
        Disponibles
      </p>
      <p className="mt-3 font-serif text-5xl font-medium tracking-[0.08em] text-gold-metal sm:text-6xl">
        <CountUp to={inventory.remaining} /> / {PRODUCT.totalUnits}
      </p>
      <p className="mt-3 text-[12px] uppercase tracking-[0.24em] text-gold-soft">
        Unidades disponibles
      </p>

      {/* Luminous reflection below the plaque */}
      <div className="absolute -bottom-2 left-1/2 h-6 w-4/5 -translate-x-1/2 rounded-full bg-gold/20 blur-md" />
    </div>
  );
}
