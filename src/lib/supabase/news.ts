import { CONTENT_POLICY } from "./public-content-policy";
import { publicRead } from "./public-read";
import { createPublicClient } from "./public";
import { NEWS_ALERT_CATEGORY, type NewsItem } from "@/types/news";
export const NEWS_BUCKET = "news-images";
export function newsImageUrl(supabase: Awaited<ReturnType<typeof createPublicClient>>, path: string | null) {
  return path ? supabase.storage.from(NEWS_BUCKET).getPublicUrl(path).data.publicUrl : null;
}
type PublicNewsRecord = Omit<NewsItem, "author_id" | "author">;
function published(items: PublicNewsRecord[]): NewsItem[] {
  const time = Date.now();
  return items.filter(item => item.status === "published" && item.published_at && Date.parse(item.published_at) <= time)
    .sort((a,b) => Number(b.featured)-Number(a.featured) || Date.parse(b.published_at!)-Date.parse(a.published_at!))
    .map(item => ({ ...item, author_id: null }));
}
export async function getPublicNews(limit?: number) {
  const result = await publicRead<PublicNewsRecord[]>("news", []);
  if (result.confirmedAt && Date.now() - result.confirmedAt >= CONTENT_POLICY.editorial.maxAgeMs) return { ...result, data: [] as NewsItem[], unavailable: true, source: "expired" as const };
  const data = published(result.data);
  return { ...result, data: limit ? data.slice(0,limit) : data };
}
export async function getPublicFeaturedAlert() {
  const result = await publicRead<PublicNewsRecord[]>("alerts", []);
  return { ...result, data: published(result.data).filter(item => item.featured && item.category === NEWS_ALERT_CATEGORY && (!item.alert_ends_at || Date.parse(item.alert_ends_at)>Date.now()))
    .sort((a,b) => Date.parse(b.published_at!)-Date.parse(a.published_at!))[0] ?? null };
}
export async function getPublicNewsDetail(slug: string) {
  const result = await publicRead<PublicNewsRecord[]>("news", []);
  const item = published(result.data).find(item => item.slug === slug) ?? null;
  if (result.confirmedAt && Date.now() - result.confirmedAt >= CONTENT_POLICY.editorial.maxAgeMs && item?.content_module !== "mesh_pricing") return { ...result, data: null, unavailable: true, source: "expired" as const };
  return { ...result, data: item };
}
