import { Clock3, Headset, Mail, MapPin, Phone } from "lucide-react";
import homeStyles from "./conectar-play-home-section.module.css";

import { WhatsAppIcon } from "@/components/public/whatsapp-icon";
import { isAllowedContactNumber } from "@/lib/validations/contact-information";
import type { ContactInformation } from "@/types/contact-information";

type ContactVariant = "default" | "hogar" | "corporativo";

function HoursList({ value, dark, cardLayout = false }: Readonly<{ value: string; dark: boolean; cardLayout?: boolean }>) {
  const lines = value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);

  return (
    <ul className={cardLayout ? `mt-3 space-y-2 text-base leading-7 ${dark ? "text-slate-300" : "text-slate-600"} sm:pl-13` : `mt-3 space-y-1 text-sm leading-6 ${dark ? "text-slate-300" : "text-slate-600"}`}>
      {lines.map((line, index) => <li className="break-words" key={`${line}-${index}`}>{line}</li>)}
    </ul>
  );
}

export function ContactSection({ contact, unavailable, homeCorporativo = false, homeHogar = false }: Readonly<{ contact: ContactInformation | null; unavailable: boolean; homeCorporativo?: boolean; homeHogar?: boolean }>) {
  const whatsapp = contact?.whatsapp && isAllowedContactNumber(contact.whatsapp) ? contact.whatsapp : null;
  const whatsappDigits = whatsapp?.replace(/\D/g, "") ?? "";
  const validPhone = contact?.phone && isAllowedContactNumber(contact.phone) ? contact.phone : null;
  const phoneDigits = validPhone?.replace(/\D/g, "") ?? "";
  const phone = validPhone && phoneDigits !== whatsappDigits ? validPhone : null;
  const mapUrl = contact?.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contact.address)}` : null;
  const variant: ContactVariant = homeCorporativo ? "corporativo" : homeHogar ? "hogar" : "default";
  const isHome = variant === "hogar";
  const dark = variant === "corporativo";
  const separateCards = isHome || dark;
  const accent = variant === "corporativo" ? "text-corporate-accent-soft" : isHome ? "text-xs font-black tracking-[0.18em] uppercase text-[#315C88]" : "public-eyebrow";
  const focusAccent = variant === "corporativo" ? "focus-visible:outline-corporate-accent-soft" : isHome ? "focus-visible:outline-[#315C88]" : "focus-visible:outline-home-accent";
  const surface = isHome ? "border-[#D7E4F2] bg-white shadow-sm" : dark ? "border-white/10 bg-white/[0.055] shadow-sm" : "border-slate-200 bg-white shadow-sm";
  const muted = isHome ? "text-slate-600" : dark ? "text-slate-300" : "text-slate-600";
  const heading = isHome ? "text-[#071C31]" : dark ? "text-white" : "text-slate-950";
  const guardNote = variant === "corporativo"
    ? "text-[#9bb7ff]"
    : variant === "hogar"
      ? "text-[#315C88]"
      : "text-orange-800";

  return (
    <section className={`scroll-mt-24 ${isHome ? "bg-[#EAF2FA] py-16 sm:py-20" : dark ? "bg-[#06182c] py-16 text-white sm:py-20" : "border-t border-slate-200 bg-slate-50 py-16 sm:py-20"}`} id="contacto" aria-labelledby="contact-title" data-contact-variant={variant}>
      <div className="public-container min-w-0">
        <div className="min-w-0 max-w-3xl">
          <p className={dark ? "text-xs font-black tracking-[0.2em] uppercase text-corporate-accent-soft sm:text-sm" : isHome ? "public-eyebrow text-xs font-black tracking-[0.18em] uppercase" : accent}>{dark ? "CONTACTO" : "Contacto"}</p>
          {isHome ? (
            <h2 className="public-heading mt-3" id="contact-title">
              <span className="block text-brand-navy-deep">Estamos cerca tuyo.</span>
              <span className={`block ${homeStyles.accent}`}>Hablemos.</span>
            </h2>
          ) : dark ? (
            <h2 className={`mt-3 text-[clamp(1.625rem,8vw,1.875rem)] leading-9 font-black tracking-tight text-balance sm:text-5xl sm:leading-none ${heading}`} id="contact-title">
              <span className="block">¿Necesitás ayuda o</span>{" "}
              <span className="block" data-corporate-part="title-highlight">querés contratar?</span>
            </h2>
          ) : <h2 className={`mt-3 text-3xl font-black tracking-tight text-balance sm:text-5xl ${heading}`} id="contact-title">¿Necesitás ayuda o querés contratar?</h2>}
          <p className={`mt-4 max-w-2xl text-base leading-7 sm:text-lg ${muted}`}>{isHome ? "Ya sea para contratar un servicio o resolver una consulta, estamos para ayudarte." : "Te atendemos de forma directa, con la cercanía de siempre."}</p>
        </div>

        {unavailable ? <p className="public-empty-state" role="status">Los datos de contacto no están disponibles en este momento.</p> : contact ? (
          <div className={separateCards ? "mt-8 grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]" : `mt-8 box-border w-full min-w-0 max-w-full overflow-hidden rounded-3xl border ${surface}`}>
            <div className={separateCards ? "contents" : "grid w-full min-w-0 max-w-full gap-7 p-5 sm:p-7 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-10 lg:p-9"}>
              <div className={separateCards ? `min-w-0 max-w-full rounded-2xl border p-6 sm:p-8 ${surface}` : "min-w-0 max-w-full"}>
                {separateCards && <h3 className={dark ? "text-xl font-bold text-white sm:text-2xl" : "text-xl font-bold text-brand-navy-deep sm:text-2xl"}>Comunicate con nosotros</h3>}
                <div className={separateCards ? "mt-5 flex min-w-0 max-w-full flex-col gap-3" : "flex min-w-0 max-w-full flex-col gap-3 sm:flex-row sm:flex-wrap"}>
                  {whatsapp && (
                    <a className={`inline-flex min-h-12 w-full min-w-0 max-w-full items-center justify-center gap-2 rounded-xl bg-whatsapp px-4 py-3 text-center font-extrabold text-brand-navy-deep transition hover:bg-whatsapp-strong hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-whatsapp ${separateCards ? "sm:min-h-14 sm:px-6" : "sm:w-auto sm:px-5"}`} href={`https://wa.me/${whatsappDigits}`} rel="noopener noreferrer" target="_blank">
                      <span className="shrink-0"><WhatsAppIcon /></span> <span className="min-w-0">Hablar por WhatsApp</span>
                    </a>
                  )}
                  {phone && (
                    <a className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border px-5 py-3 font-bold transition focus-visible:outline-2 focus-visible:outline-offset-4 ${focusAccent} ${dark ? "border-white/20 bg-white/[0.04] text-white hover:bg-white/10" : "border-slate-300 text-brand-navy-deep hover:border-slate-400 hover:bg-slate-50"}`} href={`tel:${phone.replace(/[^\d+]/g, "")}`}>
                      <Phone className={isHome ? "size-4 text-home-accent-strong" : dark ? "size-4 text-corporate-accent-soft" : "size-4"} aria-hidden="true" /> Llamar
                    </a>
                  )}
                </div>

                <dl className={`mt-7 flex flex-col gap-5 border-t pt-6 ${isHome ? "border-[#D7E4F2]" : dark ? "border-white/10" : "border-slate-200"}`}>
                  {contact.commercial_email && (
                    <div className="min-w-0">
                      <dt className={`flex items-center gap-2 text-xs font-black tracking-[0.14em] uppercase ${isHome ? "text-brand-navy-deep" : dark ? "text-corporate-accent-soft" : "text-slate-500"}`}><Mail className={isHome ? "size-5 text-home-accent-strong" : dark ? "size-5 text-corporate-accent-soft" : "size-4"} aria-hidden="true" /> Email comercial</dt>
                      <dd className="mt-2 min-w-0 max-w-full"><a className={`block max-w-full [overflow-wrap:anywhere] font-bold underline-offset-4 hover:underline ${dark ? "text-white" : "text-brand-navy-deep"} ${focusAccent}`} href={`mailto:${contact.commercial_email}`}>{contact.commercial_email}</a></dd>
                    </div>
                  )}
                  {contact.address && mapUrl && (
                    <div className="min-w-0">
                      <dt className={`flex items-center gap-2 text-xs font-black tracking-[0.14em] uppercase ${isHome ? "text-[#315C88]" : dark ? "text-corporate-accent-soft" : "text-slate-500"}`}><MapPin className={isHome ? "size-5 text-home-accent-strong" : dark ? "size-5 text-corporate-accent-soft" : "size-4"} aria-hidden="true" /> Dirección</dt>
                      <dd className="mt-2"><a className={`break-words font-bold underline-offset-4 hover:underline ${dark ? "text-white" : "text-brand-navy-deep"} ${focusAccent}`} href={mapUrl} rel="noopener noreferrer" target="_blank">{contact.address}</a></dd>
                    </div>
                  )}
                </dl>
              </div>

              {(contact.business_hours || contact.guard_hours) && (
                <div className={`min-w-0 max-w-full divide-y rounded-2xl border ${isHome ? "divide-[#D7E4F2] border-[#D7E4F2] bg-white shadow-sm" : dark ? `divide-white/10 ${surface}` : "divide-slate-200 border-slate-200 bg-slate-50"}`}>
                  {contact.business_hours && (
                    <div className={separateCards ? "min-w-0 p-6 sm:p-8" : "min-w-0 p-5 sm:p-6"}>
                      <h3 className={separateCards ? `flex items-center gap-3 text-lg font-bold ${dark ? "text-white" : "text-brand-navy-deep"}` : `flex items-center gap-2 font-bold ${heading}`}>
                        {separateCards ? <span className={dark ? "grid size-10 shrink-0 place-items-center rounded-xl bg-[color:color-mix(in_srgb,var(--corporate-sky)_12%,transparent)] text-corporate-accent-soft" : "grid size-10 shrink-0 place-items-center rounded-xl bg-home-surface text-home-accent-strong"}><Clock3 className="size-5" aria-hidden="true" /></span> : <Clock3 className={`size-5 ${accent}`} aria-hidden="true" />} Atención habitual
                      </h3>
                      <HoursList dark={dark} cardLayout={separateCards} value={contact.business_hours} />
                    </div>
                  )}
                  {contact.guard_hours && (
                    <div className={separateCards ? "min-w-0 p-6 sm:p-8" : "min-w-0 p-5 sm:p-6"}>
                      <h3 className={separateCards ? `flex items-center gap-3 text-lg font-bold ${dark ? "text-white" : "text-brand-navy-deep"}` : `flex items-center gap-2 font-bold ${heading}`}>
                        {separateCards ? <span className={dark ? "grid size-10 shrink-0 place-items-center rounded-xl bg-[color:color-mix(in_srgb,var(--corporate-sky)_12%,transparent)] text-corporate-accent-soft" : "grid size-10 shrink-0 place-items-center rounded-xl bg-home-surface text-home-accent-strong"}><Headset className="size-5" aria-hidden="true" /></span> : <Headset className={`size-5 ${accent}`} aria-hidden="true" />} Guardia de soporte
                      </h3>
                      <HoursList dark={dark} cardLayout={separateCards} value={contact.guard_hours} />
                      <p className={`mt-3 text-sm leading-5 font-semibold ${guardNote}`}>Durante la guardia podés comunicarte al mismo número habitual.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : <p className="public-empty-state">Próximamente vas a poder encontrar aquí todos nuestros canales de contacto.</p>}
      </div>
    </section>
  );
}
