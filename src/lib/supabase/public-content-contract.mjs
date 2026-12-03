function record(value) {
    return Boolean(value && typeof value === "object" && !Array.isArray(value));
}
function strings(row, fields) {
    return fields.every(field => typeof row[field] === "string");
}
function nullableStrings(row, fields) {
    return fields.every(field => row[field] === null || typeof row[field] === "string");
}
function date(value) {
    return value === null || typeof value === "string" && Number.isFinite(Date.parse(value));
}
export function validNews(row) {
    return record(row) && strings(row, ["id", "title", "slug", "content", "created_at"])
        && nullableStrings(row, ["excerpt", "cover_image", "category", "content_module"])
        && row.status === "published" && typeof row.featured === "boolean"
        && typeof row.published_at === "string" && date(row.published_at) && date(row.alert_ends_at);
}
export function validEvent(row) {
    return record(row) && strings(row, ["id", "title", "slug", "summary", "description", "created_at"])
        && nullableStrings(row, ["image_path", "location", "address", "button_text", "button_url"])
        && row.status === "published" && typeof row.featured === "boolean" && date(row.starts_at) && date(row.ends_at);
}
export function validFaq(row) {
    return record(row) && strings(row, ["id", "question", "answer"]) && row.active === true && typeof row.display_order === "number";
}
export function validGeneralFaq(row) {
    return record(row) && validFaq(row) && strings(row, ["category", "created_at", "updated_at"]) && typeof row.featured === "boolean";
}
export function validContact(row) {
    return record(row) && strings(row, ["id"]) && nullableStrings(row, ["phone", "whatsapp", "commercial_email", "address", "business_hours", "guard_hours"]);
}
export function validSocial(row) {
    return record(row) && strings(row, ["id", "platform", "url"]) && row.active === true && typeof row.display_order === "number";
}
function finite(value, nullable = false) { return nullable && value === null || typeof value === "number" && Number.isFinite(value) && value >= 0; }
function fields(row, required, optional) { return strings(row, required) && nullableStrings(row, optional); }
export function validPlan(value) {
    if (!record(value))
        return false;
    return fields(value, ["id", "name", "slug"], ["description", "promotion_label", "promotion_start", "promotion_end"]) && value.active === true && typeof value.featured === "boolean" &&
        [value.speed_mbps, value.regular_price, value.display_order].every(v => finite(v)) && finite(value.upload_speed_mbps, true) && finite(value.promotional_price, true) && date(value.promotion_start) && date(value.promotion_end) &&
        Array.isArray(value.plan_features) && value.plan_features.every(v => record(v) && typeof v.text === "string" && finite(v.display_order));
}
export function validPlayPlan(value) {
    return record(value) && fields(value, ["id", "name", "slug"], ["description", "promotion_label", "promotion_start", "promotion_end"]) && value.active === true && typeof value.featured === "boolean" && typeof value.includes_football === "boolean" &&
        finite(value.promotional_price) && finite(value.display_order) && finite(value.promotion_discount_percent, true) && finite(value.promotion_duration_months, true) && date(value.promotion_start) && date(value.promotion_end);
}
export function validPlayPack(value) { return record(value) && fields(value, ["id", "name"], ["description"]) && value.active === true && finite(value.price, true) && finite(value.display_order); }
export function validPlaySettings(value) {
    return record(value) && fields(value, ["id"], ["web_url", "short_description", "compatibility_text", "incompatible_tv_text", "onn_description", "support_text"]) && value.active === true && typeof value.onn_enabled === "boolean" &&
        finite(value.channel_count) && finite(value.simultaneous_devices) && [value.onn_sale_price, value.onn_rental_price, value.onn_rental_two_price].every(v => finite(v, true));
}
export function validMesh(value) { return record(value) && fields(value, ["id", "updated_at"], ["price_label"]) && value.active === true && ["rental", "purchase"].includes(value.mode) && finite(value.price) && finite(value.equipment_count) && finite(value.display_order); }
export function validSetting(value) {
    if (!record(value) || typeof value.key !== "string")
        return false;
    if (["internet_installation_price", "internet_installation_installment_count", "internet_installation_installment_price"].includes(value.key))
        return finite(value.value);
    return ["internet_installation_benefits_text", "site_name", "footer_tagline", "self_service_url", "seo_default_title", "seo_default_description"].includes(value.key) && typeof value.value === "string";
}
export function validPromotion(value) {
    if (!value || typeof value !== "object")
        return false;
    const row = value;
    return ["id", "title", "slug", "summary", "description", "created_at", "updated_at"].every(k => typeof row[k] === "string") &&
        ["image_path", "button_text", "button_url", "starts_at", "ends_at"].every(k => row[k] === null || typeof row[k] === "string") &&
        [row.starts_at, row.ends_at].every(v => v === null || typeof v === "string" && Number.isFinite(Date.parse(v))) &&
        row.active === true && typeof row.featured === "boolean" && typeof row.display_order === "number" &&
        Array.isArray(row.placements) && row.placements.every(v => ["home", "plans", "top_bar", "conectar_play"].includes(v));
}

// One contract shared by the Next process and the private Docker CLI.
// Schema 2 health cannot be confused with a heartbeat from the previous implementation.
export const SNAPSHOT_SCHEMA_VERSION = 1;
export const HEALTH_SCHEMA_VERSION = 2;
export const CONTENT_CONTRACT_VERSION = 1;
const minute = 60_000;
const day = 24 * 60 * minute;
export const PRICE_CONFIRMATION_AGE_MS = day;
export const SYNC_BUDGET_MS = 12_000;
export const SYNC_CONCURRENCY = 2;
export const CONTENT_POLICY = /** @type {const} */ ({
  commercial: { freshMs: 5 * minute, maxAgeMs: 30 * day, commercial: true },
  information: { freshMs: 15 * minute, maxAgeMs: 90 * day },
  editorial: { freshMs: 5 * minute, maxAgeMs: 7 * day },
  events: { freshMs: 5 * minute, maxAgeMs: day },
  timeSensitive: { freshMs: minute, maxAgeMs: 10 * minute },
});
export const PUBLIC_RESOURCE_CONTRACT = /** @type {const} */ ({
  plans: { domain: "plans", policy: CONTENT_POLICY.commercial, critical: true, select: "id,name,slug,speed_mbps,upload_speed_mbps,description,regular_price,promotional_price,promotion_label,promotion_start,promotion_end,featured,active,display_order,plan_features(id,text,display_order)" },
  settings: { domain: "settings", policy: CONTENT_POLICY.commercial, critical: true, required: ["key", "internet_installation_price"], select: "key,value" },
  "play-settings": { domain: "play", policy: CONTENT_POLICY.commercial, critical: true, singleton: true, select: "id,active,channel_count,simultaneous_devices,web_url,short_description,compatibility_text,incompatible_tv_text,onn_enabled,onn_sale_price,onn_rental_price,onn_rental_two_price,onn_description,support_text" },
  "play-plans": { domain: "play", policy: CONTENT_POLICY.commercial, critical: true, select: "id,name,slug,description,promotional_price,promotion_label,promotion_discount_percent,promotion_duration_months,promotion_start,promotion_end,includes_football,active,featured,display_order" },
  "play-packs": { domain: "play", policy: CONTENT_POLICY.commercial, critical: false, select: "id,name,description,price,active,display_order" },
  "play-faqs": { domain: "play", policy: CONTENT_POLICY.information, critical: false, select: "id,question,answer,active,display_order" },
  mesh: { domain: "mesh", policy: CONTENT_POLICY.commercial, critical: true, select: "id,mode,equipment_count,price,price_label,active,display_order,updated_at" },
  faqs: { domain: "faqs", policy: CONTENT_POLICY.information, critical: false, select: "id,question,answer,category,active,featured,display_order,created_at,updated_at" },
  contact: { domain: "contact", policy: CONTENT_POLICY.information, critical: false, singleton: true, select: "id,phone,whatsapp,commercial_email,address,business_hours,guard_hours" },
  social: { domain: "social", policy: CONTENT_POLICY.information, critical: false, select: "id,platform,url,active,display_order" },
  news: { domain: "news", policy: { ...CONTENT_POLICY.editorial, maxAgeMs: CONTENT_POLICY.commercial.maxAgeMs }, critical: true, required: ["content_module", "mesh_pricing"], select: "id,title,slug,excerpt,content,cover_image,category,status,featured,published_at,alert_ends_at,content_module,created_at,updated_at" },
  alerts: { domain: "news", policy: CONTENT_POLICY.timeSensitive, critical: false, select: "id,title,slug,excerpt,content,cover_image,category,status,featured,published_at,alert_ends_at,content_module,created_at,updated_at" },
  events: { domain: "events", policy: CONTENT_POLICY.events, critical: false, select: "id,title,slug,summary,description,image_path,location,address,starts_at,ends_at,status,featured,button_text,button_url,created_at,updated_at" },
  promotions: { domain: "promotions", policy: CONTENT_POLICY.timeSensitive, critical: false, select: "id,title,slug,summary,description,image_path,button_text,button_url,starts_at,ends_at,active,featured,placements,display_order,created_at,updated_at" },
});
export const PUBLIC_RESOURCE_KEYS = Object.freeze(Object.keys(PUBLIC_RESOURCE_CONTRACT));
export const PUBLIC_DOMAINS = Object.freeze([...new Set(Object.values(PUBLIC_RESOURCE_CONTRACT).map(row => row.domain))]);
export const PUBLIC_FIELDS = Object.fromEntries(Object.entries(PUBLIC_RESOURCE_CONTRACT).map(([key,row]) => [key,row.select]));
const validators = {
  plans: validPlan, settings: validSetting, "play-settings": validPlaySettings, "play-plans": validPlayPlan,
  "play-packs": validPlayPack, "play-faqs": validFaq, mesh: validMesh, faqs: validGeneralFaq,
  contact: validContact, social: validSocial, news: validNews, alerts: validNews, events: validEvent, promotions: validPromotion,
};
function selectedFields(key) { return PUBLIC_RESOURCE_CONTRACT[key].select.replace(/\([^)]*\)/g, "").split(","); }
export function projectPublicRows(key, data) {
  if (!Array.isArray(data)) return data;
  const fields = selectedFields(key);
  return data.map(row => {
    if (!record(row)) return row;
    const result = Object.fromEntries(fields.map(field => [field, row[field]]));
    if (key === "plans" && Array.isArray(row.plan_features)) result.plan_features = row.plan_features.map(feature =>
      record(feature) ? Object.fromEntries(["id", "text", "display_order"].map(field => [field, feature[field]])) : feature);
    return result;
  });
}
export function validatePublicResource(key, data) {
  const spec = PUBLIC_RESOURCE_CONTRACT[key];
  return Boolean(spec && Array.isArray(data) && data.length <= (spec.singleton ? 1 : 10_000) && data.every(validators[key]));
}
export function hasOnlyPublicFields(key, data) {
  if (!Array.isArray(data)) return false;
  const allowed = new Set(selectedFields(key));
  return data.every(row => record(row) && Object.keys(row).every(field => allowed.has(field)) &&
    (key !== "plans" || !Array.isArray(row.plan_features) || row.plan_features.every(feature =>
      record(feature) && Object.keys(feature).every(field => ["id", "text", "display_order"].includes(field)))));
}
export function publicResourceComplete(key, data) {
  if (!Array.isArray(data)) return false;
  const required = PUBLIC_RESOURCE_CONTRACT[key].required;
  return !required || data.some(row => record(row) && row[required[0]] === required[1]);
}
export function visiblePublicRows(key, data, now, confirmedAt) {
  return data.filter(row => {
    if (key === "news" && now - confirmedAt >= CONTENT_POLICY.editorial.maxAgeMs && row.content_module !== "mesh_pricing") return false;
    if (key === "news" || key === "alerts") return row.status === "published" && Date.parse(String(row.published_at)) <= now &&
      (key !== "alerts" || row.alert_ends_at === null || Date.parse(String(row.alert_ends_at)) > now);
    if (key === "promotions") return row.active === true && (row.starts_at === null || Date.parse(String(row.starts_at)) <= now) &&
      (row.ends_at === null || Date.parse(String(row.ends_at)) >= now);
    return true;
  });
}
