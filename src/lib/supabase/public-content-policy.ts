/** Policy and resource identities are shared with the private deployment checker. */
import type { PUBLIC_RESOURCE_CONTRACT } from "./public-content-contract.mjs";
export { CONTENT_POLICY, PRICE_CONFIRMATION_AGE_MS, SYNC_BUDGET_MS, SYNC_CONCURRENCY, PUBLIC_DOMAINS } from "./public-content-contract.mjs";
export type ContentPolicy = { freshMs: number; maxAgeMs: number; commercial?: boolean };
export type PublicCacheDomain = (typeof PUBLIC_RESOURCE_CONTRACT)[keyof typeof PUBLIC_RESOURCE_CONTRACT]["domain"];
