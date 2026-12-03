import { cache } from "react";
import { publicRead } from "./public-read";
import type { ContactInformation } from "@/types/contact-information";
export type PublicContactInformation = { data: ContactInformation | null; unavailable: boolean };
export const getPublicContactInformation = cache(async (): Promise<PublicContactInformation> => {
  const result = await publicRead<ContactInformation[]>("contact", []);
  return { ...result, data: result.data[0] ?? null };
});
