import { Headset, MapPin, Star, UsersRound } from "lucide-react";
import homeStyles from "./conectar-play-home-section.module.css";

const metrics = [
  { value: "+3.500", label: "Clientes conectados", icon: UsersRound },
  { value: "Local", label: "Atención en Sunchales", icon: MapPin },
  { value: "24/7", label: "Guardia de soporte", icon: Headset },
  { value: "4.8/5", label: "Satisfacción de clientes", icon: Star },
] as const;

const testimonials = [
  {
    quote:
      "Instalaron el internet y las cámaras en casa el mismo día. Miro todo desde el celular y ante cualquier duda me atienden al toque.",
    name: "Lucía F.",
    role: "Cliente hogar",
    initial: "L",
  },
  {
    quote:
      "Un fin de semana se me cortó el servicio y la guardia respondió en minutos. Ese nivel de respuesta no lo tenía antes.",
    name: "Jorge M.",
    role: "Cliente hogar",
    initial: "J",
  },
  {
    quote:
      "La fibra anda siempre estable y con Conectar Play miramos todo en el living y en el celular. Cambio total.",
    name: "Sofía R.",
    role: "Cliente hogar",
    initial: "S",
  },
] as const;

export function HomeSocialProofSection() {
  return (
    <section
      aria-labelledby="home-social-proof-title"
      className="bg-white py-16 sm:py-20 lg:py-24"
    >
      <div className="public-container">
        <div className="max-w-3xl">
          <p className="public-eyebrow text-xs font-black tracking-[0.2em] uppercase sm:text-sm">
            Nos elige la región
          </p>
          <h2
            className="public-heading mt-3"
            id="home-social-proof-title"
          >
            <span className="block text-brand-navy-deep">Conectamos hogares.</span>
            <span className={`block ${homeStyles.accent}`}>Estamos cerca tuyo.</span>
          </h2>
          <p className="mt-4 text-base leading-7 text-slate-600 sm:text-lg">Tecnología, atención cercana y el compromiso de acompañarte todos los días.</p>
        </div>

        <dl className="mt-9 grid grid-cols-2 gap-y-8 sm:mt-10 lg:grid-cols-4 lg:divide-x lg:divide-[#D7E4F2]">
          {metrics.map(({ value, label, icon: Icon }) => (
            <div className="flex min-w-0 flex-col items-center px-3 text-center sm:px-6" key={label}>
              <dt className="order-2 mt-3 text-xs leading-5 font-semibold text-slate-600 sm:text-sm">{label}</dt>
              <dd className="order-1 flex flex-col items-center gap-4">
                <span className="grid size-12 place-items-center rounded-2xl bg-home-surface text-home-accent-strong" aria-hidden="true">
                  <Icon className="size-6" strokeWidth={1.75} />
                </span>
                <span className="font-display text-3xl font-bold tracking-[-0.03em] text-[#071C31] sm:text-4xl lg:text-5xl">{value}</span>
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-10 grid auto-rows-fr gap-4 md:grid-cols-2 lg:mt-12 lg:grid-cols-3 lg:gap-5">
          {testimonials.map((testimonial) => (
            <figure
              className="flex h-full flex-col rounded-2xl border border-[#D7E4F2] bg-[#F7F9FC] p-6 shadow-sm shadow-slate-950/5 sm:p-7 md:last:col-span-2 lg:last:col-span-1"
              key={testimonial.name}
            >
              <div
                aria-label="5 de 5 estrellas"
                className="flex gap-1 text-home-accent-strong"
                role="img"
              >
                {Array.from({ length: 5 }, (_, index) => (
                  <Star aria-hidden="true" className="size-4 fill-current" key={index} strokeWidth={1.5} />
                ))}
              </div>
              <blockquote className="mt-5 flex-1 text-base leading-7 text-slate-700">
                <p>“{testimonial.quote}”</p>
              </blockquote>
              <figcaption className="mt-6 flex items-center gap-3 border-t border-[#D7E4F2] pt-5">
                <span
                  aria-hidden="true"
                  className="font-display flex size-11 shrink-0 items-center justify-center rounded-full bg-[#EAF2FA] font-bold text-[#315C88]"
                >
                  {testimonial.initial}
                </span>
                <span>
                  <span className="block text-sm font-bold text-[#071C31]">
                    {testimonial.name}
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-500">
                    {testimonial.role}
                  </span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
