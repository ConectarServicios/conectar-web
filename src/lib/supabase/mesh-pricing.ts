import { cache } from "react";
import { publicRead } from "@/lib/supabase/public-read";

import { createClient } from "@/lib/supabase/server";
import type { MeshPricing } from "@/types/mesh-pricing";

const MESH_PRICING_SELECT = "id,mode,equipment_count,price,price_label,active,display_order,updated_at";

function normalizeRows(rows: unknown[] | null): MeshPricing[] {
  return (rows ?? []).map((row) => {
    const item = row as Omit<MeshPricing, "price"> & { price: number | string };
    return { ...item, price: Number(item.price) };
  });
}

export const getPublicMeshPricing = cache(async () => {
  const result = await publicRead<MeshPricing[]>("mesh", []);
  return { ...result, data: result.data.filter(row => row.active).sort((a,b) => b.mode.localeCompare(a.mode) || a.equipment_count-b.equipment_count || a.display_order-b.display_order).map(row => ({ ...row, priceUncertain: result.priceUncertain })) };
});

export async function getAdminMeshPricing() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("mesh_pricing")
    .select(MESH_PRICING_SELECT)
    .order("mode", { ascending: false })
    .order("equipment_count", { ascending: true });

  if (error) {
    console.error("Unable to load administrative Mesh pricing", error);
    return { data: null, unavailable: true as const };
  }
  return { data: normalizeRows(data), unavailable: false as const };
}
