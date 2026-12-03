import { publicRead } from "./public-read";
import type { ConectarPlayFaq, ConectarPlayPack, ConectarPlayPlan, ConectarPlaySettings } from "@/types/conectar-play";
export async function getPlaySettings() {
  const result = await publicRead<ConectarPlaySettings[]>("play-settings", []);
  return { ...result, data: result.data[0] ? { ...result.data[0], priceUncertain: result.priceUncertain } : null };
}
export async function getPlayPlans() {
  const result = await publicRead<ConectarPlayPlan[]>("play-plans", []);
  return { ...result, data: result.data.filter(row => row.active).sort((a,b) => a.display_order-b.display_order || a.name.localeCompare(b.name)).map(row => ({ ...row, priceUncertain: result.priceUncertain })) };
}
export async function getPlayPacks() {
  const result = await publicRead<ConectarPlayPack[]>("play-packs", []);
  return { ...result, data: result.data.filter(row => row.active).sort((a,b) => a.display_order-b.display_order || a.name.localeCompare(b.name)).map(row => ({ ...row, priceUncertain: result.priceUncertain })) };
}
export async function getPlayFaqs() {
  const result = await publicRead<ConectarPlayFaq[]>("play-faqs", []);
  return { ...result, data: result.data.filter(row => row.active).sort((a,b) => a.display_order-b.display_order || a.question.localeCompare(b.question)) };
}
