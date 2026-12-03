import { publicRead } from "./public-read";
import { createPublicClient } from "./public";
import type { Promotion, PromotionPlacement, PromotionStatus } from "@/types/promotions";
import { isExternalPublicUrl } from "@/lib/utils/public-navigation-url";
export const PROMOTIONS_BUCKET = "promotion-images";
export function promotionImageUrl(supabase: Awaited<ReturnType<typeof createPublicClient>>, path: string | null) {
  if (!path) return null;
  return isExternalPublicUrl(path) ? path : supabase.storage.from(PROMOTIONS_BUCKET).getPublicUrl(path).data.publicUrl;
}
export function promotionStatus(item: Pick<Promotion,"active"|"starts_at"|"ends_at">, now = new Date()): PromotionStatus {
  if (!item.active) return "inactive";
  if (item.starts_at && new Date(item.starts_at)>now) return "scheduled";
  if (item.ends_at && new Date(item.ends_at)<now) return "expired";
  return "current";
}
export async function getPublicPromotions(placement?: PromotionPlacement, limit?: number) {
  const result = await publicRead<Promotion[]>("promotions", []);
  const data = result.data.filter(item => promotionStatus(item) === "current" && (!placement || item.placements.includes(placement)))
    .sort((a,b) => Number(b.featured)-Number(a.featured) || a.display_order-b.display_order || (b.starts_at ? Date.parse(b.starts_at) : -Infinity)-(a.starts_at ? Date.parse(a.starts_at) : -Infinity) || Date.parse(b.created_at)-Date.parse(a.created_at));
  return { ...result, data: limit ? data.slice(0,limit) : data };
}
export async function getPublicPromotion(slug: string) {
  const result = await getPublicPromotions();
  return { ...result, data: result.data.find(item => item.slug === slug) ?? null };
}
