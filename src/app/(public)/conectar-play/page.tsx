import type { Metadata } from "next";
import type { LucideIcon } from "lucide-react";

import Link from "next/link";
import Image from "next/image";
import styles from "./conectar-play.module.css";
import { CalendarDays, CircleAlert, Globe2, Headset, Minus, MonitorSmartphone, Plus, ShoppingBag, Tv, UsersRound, Smartphone, Tablet, Laptop } from "lucide-react";

import { ConectarPlayPlans } from "@/components/public/conectar-play-plans";

import {
  getPlayFaqs,
  getPlayPacks,
  getPlayPlans,
  getPlaySettings,
} from "@/lib/supabase/conectar-play";
import { ContextualPromotions } from "@/components/public/contextual-promotions";
import { getPublicPromotions } from "@/lib/supabase/promotions";
import { isExternalPublicUrl, normalizePublicNavigationUrl } from "@/lib/utils/public-navigation-url";

export const metadata: Metadata = {
  title: "Conectar Play | Conectar Servicios",
  description: "Información, planes y compatibilidad de Conectar Play.",
  alternates: { canonical: "/conectar-play" },
};

export default async function ConectarPlayPage() {
  const contextualPromotions = getPublicPromotions("conectar_play");
  const [settingsResult, plansResult, packsResult, faqsResult] =
    await Promise.all([
      getPlaySettings(),
      getPlayPlans(),
      getPlayPacks(),
      getPlayFaqs(),
    ]);

  const settings = settingsResult.data;
  const plans = plansResult.data;
  const showsCompatibility = Boolean(
    settings && (settings.compatibility_text || settings.incompatible_tv_text),
  );
  const webUrl = settings?.web_url
    ? normalizePublicNavigationUrl(settings.web_url)
    : null;
  const hasStickRental = Boolean(
    settings &&
      (settings.onn_rental_price != null || settings.onn_rental_two_price != null),
  );

  const compatibilityIntro = settings?.compatibility_text?.split(/(?<=[.!?])\s+/)[0] ?? null;
  const compatibilityConditions = settings?.compatibility_text?.slice(compatibilityIntro?.length ?? 0).trim();
  const devices = [
    { label: "Celulares Android", icon: Smartphone, mentioned: /android/i },
    { label: "iPhone", icon: Smartphone, mentioned: /iphone/i },
    { label: "iPad y tablets compatibles", icon: Tablet, mentioned: /ipad|tablet/i },
    { label: "Computadoras · navegador web", icon: Laptop, mentioned: /navegador|computador|web/i },
    { label: "Smart TVs compatibles", icon: Tv, mentioned: /smart\s*tvs?/i },
  ].filter(device => device.mentioned.test(settings?.compatibility_text ?? ""));

  return (
    <main data-public-page="conectar-play">
      <section className={`${styles.hero} bg-[#071C31] py-6 text-white sm:py-8`}>
        <div className="public-container">
          <p className="text-xs font-black tracking-[.18em] text-[#D7E4F2] uppercase">
            Conectar Play
          </p>
          <h1 className="mt-3 text-3xl leading-tight font-black tracking-tight text-balance sm:text-4xl lg:text-[2.75rem]">
            {settings?.channel_count
              ? <>Más de {settings.channel_count} canales para <span className={styles.accent}>disfrutar donde quieras.</span></>
              : "Entretenimiento para clientes de Internet Conectar."}
          </h1>
          {settings?.short_description && (
            <p className="mt-3 max-w-3xl text-sm leading-6 text-[#D7E4F2] sm:text-base sm:leading-7">
              {settings.short_description}
            </p>
          )}
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <a className="public-button-primary bg-[#FF9954] bg-none text-center text-[#071C31] motion-reduce:transform-none motion-reduce:transition-none" href="#planes-play">
              Ver planes
            </a>
            {webUrl && isExternalPublicUrl(webUrl) && (
              <a
                aria-label="Abrir Conectar Play Web (abre en una pestaña nueva)"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#D7E4F2]/40 bg-[#315C88] px-6 py-3 text-center font-bold text-white transition duration-150 hover:brightness-110 motion-safe:hover:-translate-y-px motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D7E4F2]"
                href={webUrl}
                rel="noopener noreferrer"
                target="_blank"
              >
                Abrir Conectar Play Web
              </a>
            )}
          </div>
        </div>
      </section>

      <ContextualPromotions placement="conectar_play" result={contextualPromotions} />

      <section className="scroll-mt-24 bg-white py-12 sm:py-16" id="planes-play">
        <div className="public-container">
          <p className="public-eyebrow text-[#315C88]">Planes y precios</p>

          <h2 className={`public-heading mt-3 ${styles.heading}`}>Elegí tu <span className={styles.accent}>experiencia.</span></h2>

          {plansResult.unavailable ? (
            <p className="public-empty-state" role="status">Los planes de Conectar Play no están disponibles temporalmente. <Link className="font-bold underline" href="/#contacto">Consultanos por Conectar Play.</Link></p>
          ) : plans.length ? (
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              <ConectarPlayPlans className="contents" plans={plans} variant="home" />
            </div>
          ) : (
            <p className="public-empty-state">
              Próximamente vas a encontrar aquí los planes disponibles.
            </p>
          )}
        </div>
      </section>

      {settingsResult.unavailable && (
        <section className="bg-slate-50 py-12"><div className="public-container"><p className="public-empty-state" role="status">La información de Conectar Play no está disponible temporalmente.</p></div></section>
      )}

      {settings && (
        <section className="bg-[#D7E4F2] py-12 sm:py-16" aria-labelledby="play-benefits-title">
          <div className="public-container">
            <p className="public-eyebrow text-[#315C88]">Qué incluye</p>

            <h2 className={`public-heading mt-3 ${styles.heading}`} id="play-benefits-title">Disfrutá <span className={styles.accent}>Conectar Play.</span></h2>

            <ul className={styles.benefits}>
              <Info
                icon={Tv}
                title="Canales"
                text={`Más de ${settings.channel_count} canales, HBO y HBO Max incluidos. El plan con Pack Fútbol suma ESPN Premium y TNT Sports.`}
              />

              <Info
                icon={UsersRound}
                title="Uso simultáneo"
                text={`Hasta ${settings.simultaneous_devices} dispositivos simultáneos`}
              />

              {settings.compatibility_text && (
                <Info
                  icon={MonitorSmartphone}
                  title="Múltiples pantallas"
                  text={compatibilityIntro ?? settings.compatibility_text}
                />
              )}

              <Info
                icon={Globe2}
                title="Acceso web"
                text="Podés ver Conectar Play directamente desde tu navegador, sin necesidad de instalar la aplicación."
              />
            </ul>
          </div>
        </section>
      )}

      {showsCompatibility && settings && (
        <section className="bg-[#F7F9FC] py-12 sm:py-16" id="compatibilidad" aria-labelledby="play-compatibility-title">
          <div className="public-container">
            <p className="public-eyebrow text-[#315C88]">Compatibilidad</p>
            <h2 className={`public-heading mt-3 ${styles.heading}`} id="play-compatibility-title">
              Tus contenidos favoritos, <span className={styles.accent}>en múltiples pantallas.</span>
            </h2>
            {compatibilityIntro && <p className={styles.intro}>{compatibilityIntro}</p>}
            {devices.length > 0 && (
              <ul className={styles.devices} aria-label="Dispositivos mencionados en la información de compatibilidad">
                {devices.map(({ label, icon: Icon }) => (
                  <li key={label}>
                    <Icon aria-hidden="true" size={32} strokeWidth={1.5} />
                    <p>{label}</p>
                  </li>
                ))}
              </ul>
            )}
            {compatibilityConditions && <p className={styles.conditions}>{compatibilityConditions}</p>}
            {settings.incompatible_tv_text && (
              <aside className={styles.notice} role="note">
                <CircleAlert aria-hidden="true" size={24} strokeWidth={1.75} />
                <p>{settings.incompatible_tv_text}</p>
              </aside>
            )}
          </div>
        </section>
      )}

      {settings?.onn_enabled && (
        <section className={styles.stickSection} id="stick" aria-labelledby="play-stick-title">
          <div className="public-container">
            <div className={styles.stickIntro}>
              <div className="min-w-0">
                <p className="public-eyebrow text-[#315C88]">Stick Conectar Play</p>
                <h2 className={`public-heading mt-3 ${styles.heading}`} id="play-stick-title">
                  Convertí tu TV en una <span className={styles.accent}>Smart TV.</span>
                </h2>
                {settings.onn_description && <p className={styles.intro}>{settings.onn_description}</p>}
                <p className={styles.requirements}>Requiere TV con entrada HDMI y conexión a Internet.</p>
                <p className={styles.customerCondition}>
                  Disponible para clientes de Internet Conectar con servicio Conectar Play activo.
                </p>
              </div>
              <Image
                className={styles.stickImage}
                src="/images/hogar/servicios/stick-onn.webp"
                alt="Imagen ilustrativa del Stick onn. Google TV, con su control remoto y caja."
                width={1280}
                height={720}
                sizes="(min-width: 1280px) 560px, (min-width: 1024px) 45vw, 100vw"
              />
            </div>
            {settings.priceUncertain && <p className="mt-4 text-sm text-slate-600">Precios sujetos a confirmación comercial.</p>}
            {(hasStickRental || settings.onn_sale_price != null) && (
              <div className={styles.stickOptions}>
                <h3 className={styles.optionsHeading}>Elegí cómo tener <span className={styles.accent}>tu Stick.</span></h3>
                <div className={styles.optionsGrid}>
                  {hasStickRental && (
                    <article className={styles.option} aria-labelledby="play-rental-title">
                      <div className={styles.optionHeader}>
                        <CalendarDays aria-hidden="true" size={28} strokeWidth={1.75} />
                        <h4 id="play-rental-title">Alquiler</h4>
                      </div>
                      <div className={styles.rentalPrices}>
                        {settings.onn_rental_price != null && <RentalPrice label="1 Stick" value={settings.onn_rental_price} />}
                        {settings.onn_rental_two_price != null && <RentalPrice label="2 Sticks" value={settings.onn_rental_two_price} />}
                      </div>
                      <p className={styles.loanNote}>El Stick alquilado se entrega en comodato.</p>
                    </article>
                  )}
                  {settings.onn_sale_price != null && <Price label="Stick Conectar Play" value={settings.onn_sale_price} />}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {packsResult.unavailable ? (
        <section className="bg-[#F7F9FC] py-12"><div className="public-container"><p className="public-empty-state" role="status">Los packs adicionales no están disponibles temporalmente.</p></div></section>
      ) : packsResult.data.length > 0 && (
        <section className="bg-[#F7F9FC] py-12 sm:py-16">
          <div className="public-container">
            <p className="public-eyebrow text-[#315C88]">Packs adicionales</p>
            <h2 className={`public-heading mt-3 ${styles.heading}`}>Sumá <span className={styles.accent}>más contenido.</span></h2>
            {packsResult.priceUncertain && <p className="mt-4 text-sm text-slate-600">Precios sujetos a confirmación comercial.</p>}
            <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {packsResult.data.map((pack) => (
                <article className="flex min-w-0 flex-col rounded-2xl border border-[#D7E4F2] bg-white p-5 shadow-sm sm:p-6" key={pack.id}>
                  <h3 className="text-xl font-black text-[#071C31]">{pack.name}</h3>
                  {pack.description && (
                    <p className="mt-2 leading-7 text-slate-600">{pack.description}</p>
                  )}
                  {pack.price !== null && (
                    <p className="mt-auto pt-4 font-black text-[#315C88]">
                      {money(pack.price)} / mes
                    </p>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {faqsResult.unavailable ? (
        <section className="bg-white py-12"><div className="public-container"><p className="public-empty-state" role="status">Las preguntas de Conectar Play no están disponibles temporalmente.</p></div></section>
      ) : faqsResult.data.length > 0 && (
        <section className="bg-white py-12 sm:py-16">
          <div className="public-container">
            <p className="public-eyebrow text-[#315C88]">Preguntas frecuentes</p>
            <h2 className={`public-heading mt-3 ${styles.heading}`} id="play-faq-title">Todo lo que <span className={styles.accent}>necesitás saber.</span></h2>
            <div className={styles.faqList}>
              {faqsResult.data.map((faq) => (
                <details className={`group ${styles.faqItem}`} key={faq.id}>
                  <summary className={styles.question}>
                    <span className="min-w-0">{faq.question}</span>
                    <span aria-hidden="true" className={styles.faqIcon}>
                      <Plus className="size-6 group-open:hidden" strokeWidth={1.75} />
                      <Minus className="hidden size-6 group-open:block" strokeWidth={1.75} />
                    </span>
                  </summary>
                  <p className={styles.answer}>
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {settings?.support_text && (
        <section className="bg-[#EAF2FA] py-12 sm:py-16">
          <div className="public-container text-center">
            <Headset aria-hidden="true" className="mx-auto mb-4 size-8 text-[#315C88]" strokeWidth={1.75} />
            <p className="public-eyebrow text-[#315C88]">Soporte</p>
            <h2 className={`public-heading mt-3 ${styles.heading}`}>Estamos para <span className={styles.accent}>ayudarte.</span></h2>
            <p className="mx-auto mt-4 max-w-2xl leading-7 text-slate-600">{settings.support_text}</p>
            <Link className="public-button-primary mt-6 bg-[#FF9954] bg-none text-center text-[#071C31] motion-reduce:transform-none motion-reduce:transition-none" href="/#contacto">
              Ir a contacto
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}

function Info({
  icon: Icon,
  title,
  text,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
}) {
  return (
    <li>
      <Icon aria-hidden="true" size={28} strokeWidth={1.75} />
      <h3>{title}</h3>
      <p>{text}</p>
    </li>
  );
}

function Price({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <article className={styles.option} aria-labelledby="play-purchase-title">
      <div className={styles.optionHeader}>
        <ShoppingBag aria-hidden="true" size={28} strokeWidth={1.75} />
        <h4 id="play-purchase-title">Compra</h4>
      </div>
      <div className={styles.purchasePrice}>
        <p className={styles.optionLabel}>{label}</p>
        <p className={styles.optionPrice}>{stickMoney(value)}</p>
        <p className={styles.period}>por equipo</p>
      </div>
    </article>
  );
}

function RentalPrice({ label, value }: { label: string; value: number }) {
  return (
    <div className="min-w-0">
      <p className={styles.optionLabel}>{label}</p>
      <p className={styles.optionPrice}>{stickMoney(value)}</p>
      <p className={styles.period}>por mes</p>
    </div>
  );
}

const money = (value: number) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 2,
  }).format(value);

const stickMoney = (value: number) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
