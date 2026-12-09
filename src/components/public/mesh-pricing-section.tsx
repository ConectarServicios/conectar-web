import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { MeshEquipmentIllustration } from "./mesh-equipment-illustration";
import styles from "./mesh-news-article.module.css";
import Link from "next/link";
import { WhatsAppIcon } from "@/components/public/whatsapp-icon";
import { getPublicContactInformation } from "@/lib/supabase/contact-information";
import { getPublicMeshPricing } from "@/lib/supabase/mesh-pricing";
import { isAllowedContactNumber } from "@/lib/validations/contact-information";

const priceFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export async function MeshOptionsLink() {
  const result = await getPublicMeshPricing();
  if (!result.unavailable && result.data.length === 0) return null;

  return (
    <a
      className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#D7E4F2]/40 bg-[#315C88] px-6 py-3 text-center font-bold text-white transition duration-150 hover:brightness-110 motion-safe:hover:-translate-y-px motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D7E4F2] sm:w-fit"
      href="#equipos-mesh"
    >
      Ver opciones de equipos <ArrowRight aria-hidden="true" size={18} />
    </a>
  );
}

export async function MeshPricingSection() {
  const [result, contact] = await Promise.all([
    getPublicMeshPricing(),
    getPublicContactInformation(),
  ]);
  const pricing = result.data;
  if (!result.unavailable && pricing.length === 0) return null;

  const rentals = pricing.filter((item) => item.mode === "rental");
  const purchase = pricing.find((item) => item.mode === "purchase");
  const whatsapp = contact.data?.whatsapp;
  const whatsappUrl = whatsapp && isAllowedContactNumber(whatsapp)
    ? `https://wa.me/${whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent("Hola, quiero consultar por WiFi Power Mesh.")}`
    : null;

  return (
    <section aria-labelledby="mesh-pricing-title" className={styles.pricing} id="equipos-mesh">
      <div className="public-container">
        <p className={styles.eyebrow}>Wi-Fi en todos tus ambientes</p>
        <h2 className={styles.heading} id="mesh-pricing-title">
          Elegí la cobertura <span className={styles.accent}>que tu hogar necesita.</span>
        </h2>
        <p className={styles.intro}>Sumá uno o más equipos Power Mesh con la modalidad que mejor se adapte a vos.</p>

        {result.unavailable && <p className="mt-5 text-sm text-slate-600" role="status">Los precios no están disponibles temporalmente. <Link className="font-bold underline" href="/#contacto">Consultanos por WiFi Power Mesh.</Link></p>}
        {result.priceUncertain && <p className="mt-4 text-sm text-slate-600">Precios sujetos a confirmación comercial.</p>}

        {rentals.length > 0 && (
          <div className="mt-8">
            <h3 className="text-xl font-black text-[#071C31]">Alquiler mensual</h3>
            <div className={styles.rentalGrid}>
              {rentals.map((item) => (
                <article className={styles.rentalCard} key={item.id}>
                  <MeshEquipmentIllustration count={item.equipment_count} />
                  <h4 className={styles.equipmentCount}>{item.equipment_count} {item.equipment_count === 1 ? "equipo" : "equipos"}</h4>
                  <p className={styles.rentalPrice}>{item.price_label || priceFormatter.format(item.price)}</p>
                  <p className={styles.rentalPeriod}>por mes</p>
                </article>
              ))}
            </div>
          </div>
        )}

        {purchase && (
          <div className="mt-8">
            <h3 className="text-xl font-black text-[#071C31]">También podés comprarlo</h3>
            <div className={styles.purchase}>
              <div className={styles.purchaseVisual}>
                <Image
                  src="/images/hogar/power-mesh/zte-h196a.webp"
                  alt="Equipo WiFi Power Mesh ZTE ZXHN H196A"
                  width={1536}
                  height={1024}
                  sizes="(min-width: 1280px) 346px, (min-width: 768px) 30vw, calc(100vw - 88px)"
                  className={styles.purchaseImage}
                />
              </div>
              <div className="min-w-0">
                <p className={styles.purchaseEyebrow}>Compra de equipos</p>
                <h4 className={styles.purchaseTitle}>Tu propio WiFi Power Mesh.</h4>
                <p className={styles.purchaseDescription}>Adquirí tu equipo y ampliá la cobertura Wi-Fi de tu hogar.</p>
                <p className={styles.purchasePrice}>{purchase.price_label || priceFormatter.format(purchase.price)}</p>
                <p className={styles.purchasePeriod}>por equipo</p>
                {whatsappUrl && (
                <a className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-whatsapp px-4 py-3 text-center font-extrabold text-brand-navy-deep transition-colors hover:bg-whatsapp-strong hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp sm:w-auto sm:shrink-0" href={whatsappUrl} rel="noopener noreferrer" target="_blank">
                  <WhatsAppIcon className="size-5 shrink-0" />
                  Consultar por WhatsApp
                </a>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
