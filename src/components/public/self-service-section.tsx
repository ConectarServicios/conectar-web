import { CreditCard, FileText, RefreshCw } from "lucide-react";
import homeStyles from "./conectar-play-home-section.module.css";

type SelfServiceSectionProps = Readonly<{
  href: string;
}>;

const benefits = [
  {
    title: "Pagos online",
    description: "Aboná tu servicio de forma rápida y segura.",
    icon: CreditCard,
  },
  {
    title: "Facturas y cuenta",
    description: "Consultá tu facturación y la información de tu servicio.",
    icon: FileText,
  },
  {
    title: "Débito automático",
    description:
      "Adherite para simplificar el pago de tus próximas facturas.",
    icon: RefreshCw,
  },
] as const;

export function SelfServiceSection({ href }: SelfServiceSectionProps) {
  return (
    <section
      aria-labelledby="self-service-title"
      className="bg-[#EAF2FA] py-16 sm:py-20"
    >
      <div className="public-container">
        <div className="max-w-3xl">
          <p className="public-eyebrow text-xs font-black tracking-[0.2em] uppercase sm:text-sm">
            Autogestión
          </p>
          <h2
            className="public-heading mt-3"
            id="self-service-title"
          >
            <span className="block text-brand-navy-deep">Tu cuenta.</span>
            <span className={`block ${homeStyles.accent}`}>A tu alcance, siempre.</span>
          </h2>
          <p className="mt-4 text-base leading-7 text-slate-600 sm:text-lg sm:leading-7">
            Consultá tus facturas, realizá pagos y administrá tu servicio online, las 24 horas y desde donde estés.
          </p>
          <a
            className="home-gradient mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-xl px-6 py-3 text-center font-extrabold text-brand-navy-deep transition hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#315C88] motion-reduce:transform-none sm:w-fit"
            data-home-action="secondary"
            href={href}
          >
            Ingresar a Autogestión
          </a>
        </div>

        <ul
          aria-label="Beneficios de Autogestión"
          className="mt-8 grid auto-rows-fr gap-4 md:grid-cols-3"
        >
          {benefits.map(({ title, description, icon: Icon }) => (
            <li className="flex min-w-0 flex-col items-start gap-5 rounded-2xl border border-[#D7E4F2] bg-white p-6 shadow-sm sm:p-7" key={title}>
              <span
                aria-hidden="true"
                className="grid size-14 shrink-0 place-items-center rounded-2xl bg-home-surface text-home-accent-strong"
              >
                <Icon className="size-7" strokeWidth={1.75} />
              </span>
              <div>
                <h3 className="text-lg font-bold text-[#071C31] sm:text-xl">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 sm:text-base">
                  {description}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
