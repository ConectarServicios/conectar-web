import { publicRead } from "./public-read";
import { createPublicClient } from "./public";
import { sortEvents, eventTemporalStatus } from "@/lib/utils/event-dates";
import type { EventItem } from "@/types/events";
import { isExternalPublicUrl } from "@/lib/utils/public-navigation-url";
export const EVENTS_BUCKET = "event-images";
export const EVENT_SELECT = "id,title,slug,summary,description,image_path,location,address,starts_at,ends_at,status,featured,button_text,button_url,created_at,updated_at";
export function eventImageUrl(supabase: Awaited<ReturnType<typeof createPublicClient>>, path: string | null) {
  if (!path) return null;
  return isExternalPublicUrl(path) ? path : supabase.storage.from(EVENTS_BUCKET).getPublicUrl(path).data.publicUrl;
}
export async function getPublicEvents() {
  const result = await publicRead<EventItem[]>("events", []);
  return { ...result, data: sortEvents(result.data.filter(item => item.status === "published")) };
}
export async function getUpcomingPublicEvents(limit?: number) {
  const result = await getPublicEvents();
  const data = result.data.filter(item => item.starts_at && ["upcoming","ongoing"].includes(eventTemporalStatus(item)))
    .sort((a,b) => Number(b.featured)-Number(a.featured) || Date.parse(a.starts_at!)-Date.parse(b.starts_at!));
  return { ...result, data: limit ? data.slice(0,limit) : data };
}
export async function getPublicEvent(slug: string) {
  const result = await getPublicEvents();
  return { ...result, data: result.data.find(item => item.slug === slug) ?? null };
}
