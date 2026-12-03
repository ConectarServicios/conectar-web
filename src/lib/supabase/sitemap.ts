import { getPublicNews } from "./news";
import { getPublicEvents } from "./events";
import { getPublicPromotions } from "./promotions";
export async function getPublicContentSitemapRecords() {
  const [news,events,promotions] = await Promise.all([getPublicNews(),getPublicEvents(),getPublicPromotions()]);
  return {
    news: news.data.map(row => ({ slug: row.slug, updated_at: "updated_at" in row && typeof row.updated_at === "string" ? row.updated_at : null })),
    events: events.data.map(row => ({ slug: row.slug, updated_at: row.updated_at ?? null })),
    promotions: promotions.data.map(row => ({ slug: row.slug, updated_at: row.updated_at ?? null })),
  };
}
