import { publicRead } from "./public-read";
import type { FaqItem } from "@/types/faqs";
export const FAQ_SELECT = "id,question,answer,category,active,featured,display_order,created_at,updated_at";
export async function getPublicFaqs() {
  const result = await publicRead<FaqItem[]>("faqs", []);
  return { ...result, data: result.data.filter(row => row.active).sort((a,b) => a.category.localeCompare(b.category) || a.display_order-b.display_order || a.question.localeCompare(b.question)) };
}
export async function getFeaturedFaqs(limit = 6) {
  const result = await publicRead<FaqItem[]>("faqs", []);
  return { ...result, data: result.data.filter(row => row.active && row.featured).sort((a,b) => a.display_order-b.display_order || a.created_at.localeCompare(b.created_at)).slice(0,limit) };
}
