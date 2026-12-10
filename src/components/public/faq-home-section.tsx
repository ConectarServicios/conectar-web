import Link from "next/link";
import homeStyles from "./conectar-play-home-section.module.css";
import { FaqAccordion } from "@/components/public/faq-accordion";
import type { FaqItem } from "@/types/faqs";

export function FaqHomeSection({ items }: Readonly<{ items: FaqItem[] }>) {
  if (!items.length) return null;
  return (
    <section className="border-t border-[#D7E4F2] bg-[#F7F9FC] py-16 sm:py-20 lg:py-24">
      <div className="public-container grid gap-9 lg:grid-cols-[.8fr_1.2fr] lg:gap-16">
        <div>
          <p className="public-eyebrow text-xs font-black uppercase tracking-[0.2em] sm:text-sm">
            Preguntas frecuentes
          </p>
          <h2 className="public-heading mt-3 text-[#071C31] lg:text-3xl xl:text-4xl">
            <span className="block">¿Tenés dudas?</span>
            <span className={`block ${homeStyles.accent}`}>Estamos para ayudarte.</span>
          </h2>
          <p className="mt-4 max-w-lg text-lg leading-8 text-slate-600">
            Encontrá respuestas rápidas a las consultas más habituales sobre
            nuestros servicios.
          </p>
          <Link
            className="public-button-primary mt-7 text-center"
            data-home-action="secondary"
            href="/preguntas-frecuentes"
          >
            Ver todas las preguntas frecuentes
          </Link>
        </div>
        <div className="self-start">
          <FaqAccordion items={items} variant="home" />
        </div>
      </div>
    </section>
  );
}
