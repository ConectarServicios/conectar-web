import { ArrowRight, Gauge, Globe2, MapPin, MonitorSmartphone } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { ConectarPlayPlans } from "@/components/public/conectar-play-plans";
import type { ConectarPlayPlan, ConectarPlaySettings } from "@/types/conectar-play";
import styles from "./conectar-play-home-section.module.css";

export function ConectarPlayHomeSection({
  settings,
  plans,
  unavailable,
}: {
  settings: ConectarPlaySettings | null;
  plans: ConectarPlayPlan[];
  unavailable: boolean;
}) {
  if (!settings && plans.length === 0 && !unavailable) return null;

  return (
    <section className={styles.section} id="conectar-play" aria-labelledby="home-play-title">
      <div className="public-container">
        <div className={styles.introduction}>
          <div className="min-w-0">
            <p className="public-eyebrow">Conectar Play</p>
            <h2 className="public-heading mt-3" id="home-play-title">
              {settings?.channel_count ? `Más de ${settings.channel_count} canales.` : "Más entretenimiento."}{" "}
              <span className={styles.accent}>Entretenimiento sin límites.</span>
            </h2>
            {settings?.short_description && (
              <p className={styles.description}>{settings.short_description}</p>
            )}
            <Link className={`public-button-primary ${styles.action}`} data-home-action="secondary" href="/conectar-play">
              Conocer Conectar Play <ArrowRight aria-hidden="true" size={18} />
            </Link>
          </div>
          <div className={styles.image}>
            <Image
              src="/images/hogar/servicios/conectar-play.webp"
              alt="Familia disfrutando de la televisión en el living de su hogar."
              fill
              sizes="(min-width: 1280px) 560px, (min-width: 1024px) 45vw, 100vw"
            />
          </div>
        </div>

        {settings && (
          <ul className={styles.benefits} aria-label="Beneficios de Conectar Play">
            <Benefit description="Cambiá de canal sin demoras." icon={Gauge} title="Zapping instantáneo" />
            <Benefit description="Contenido nacional y señales de tu zona." icon={MapPin} title="Canales locales y regionales" />
            <Benefit description="Usalo en varios equipos al mismo tiempo." icon={MonitorSmartphone} title={`Hasta ${settings.simultaneous_devices} dispositivos`} />
            <Benefit description="Miralo también desde tu navegador." icon={Globe2} title="Acceso web" />
          </ul>
        )}

        {plans.length > 0 && (
          <div className={styles.plans}>
            <p className="public-eyebrow">Elegí tu plan</p>
            <h3 className="public-heading mt-3">Tu entretenimiento, <span className={styles.accent}>a tu manera.</span></h3>
            <p className="mt-4 leading-7 text-slate-600">Opciones para disfrutar de Conectar Play.</p>
            <ConectarPlayPlans className={styles.plansGrid} plans={plans} variant="home" />
          </div>
        )}

        {settings?.onn_enabled && (
          <aside className={styles.stick} aria-labelledby="home-play-stick-title">
            <Image
              className={styles.stickImage}
              src="/images/hogar/servicios/stick-onn.webp"
              alt="Imagen ilustrativa del Stick onn. Google TV, con su control remoto y caja."
              width={1280}
              height={720}
              sizes="(min-width: 1280px) 350px, (min-width: 768px) 28vw, 100vw"
            />
            <div className="min-w-0">
              <p className={styles.stickEyebrow}>Stick Conectar Play</p>
              <h3 className="mt-2 text-2xl font-bold" id="home-play-stick-title">
                Convertí tu TV en una <span className={styles.accent}>Smart TV</span>.
              </h3>
              <p className={styles.stickDescription}>Si tu televisor no es compatible, también podés disfrutar Conectar Play con nuestro Stick.</p>
              <p className={styles.stickRequirements}>Requiere TV con entrada HDMI y conexión a Internet.</p>
              <Link className={`public-button-primary ${styles.stickAction}`} data-home-action="secondary" href="/conectar-play#stick">
                Ver opciones del Stick <ArrowRight aria-hidden="true" size={18} />
              </Link>
            </div>
          </aside>
        )}

        {unavailable && plans.length === 0 && (
          <p className="public-empty-state mt-8 p-5 sm:p-6">
            La información no está disponible temporalmente.{" "}
            <Link className="font-bold underline" href="/#contacto">Consultanos por Conectar Play.</Link>
          </p>
        )}
      </div>
    </section>
  );
}

function Benefit({ description, icon: Icon, title }: { description: string; icon: LucideIcon; title: string }) {
  return (
    <li>
      <Icon aria-hidden="true" className={styles.benefitIcon} size={28} strokeWidth={1.75} />
      <h3 className="mt-3 text-base leading-6 font-bold">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
    </li>
  );
}
