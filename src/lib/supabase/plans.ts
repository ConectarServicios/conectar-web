import { publicRead } from "./public-read";
import type { Plan } from "@/types/plans";
export async function getPublicPlans() {
  const result = await publicRead<Plan[]>("plans", []);
  return { ...result, data: result.data.filter(plan => plan.active).sort((a,b) => a.display_order-b.display_order || a.speed_mbps-b.speed_mbps || a.name.localeCompare(b.name))
    .map(plan => ({ ...plan, priceUncertain: result.priceUncertain, plan_features: [...plan.plan_features].sort((a,b) => a.display_order-b.display_order) })) };
}
