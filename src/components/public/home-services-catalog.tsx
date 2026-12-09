import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { getPublicServiceGroupsBySegment, getServiceContactHref, getServicesByGroup } from "@/data/services/queries";
import styles from "./home-services-catalog.module.css";

const presentation: Readonly<Record<string, { category: string; image: string; alt: string }>> = {
  "wifi-power-mesh": { category: "Conectividad", image: "wifi-power-mesh.webp", alt: "Router WiFi Power Mesh en un ambiente del hogar." },
  "alarma-monitoreada": { category: "Seguridad", image: "alarma-monitoreada.webp", alt: "Panel de alarma instalado en una pared interior del hogar." },
  "camaras-videovigilancia": { category: "Seguridad", image: "camaras-videovigilancia.webp", alt: "Cámara de videovigilancia instalada en el exterior de una vivienda." },
  "conectar-play": { category: "Entretenimiento", image: "conectar-play.webp", alt: "Familia disfrutando de la televisión en el living de su hogar." },
};

export function HomeServicesCatalog() {
  const groups = getPublicServiceGroupsBySegment("hogar");

  return (
    <div className={styles.catalog}>
      <p className={styles.eyebrow}>Servicios Hogar</p>
      <h2 className={styles.heading} id="hogar-title">
        Más conectividad, seguridad y <span className={styles.accent}>entretenimiento</span>.
      </h2>
      <div className={styles.grid}>
        {groups.flatMap((group) => getServicesByGroup(group.slug).map((service, index) => {
          const visual = presentation[service.slug];
          const hasOwnDestination = Boolean(service.href && service.href !== "#contacto");
          const label = hasOwnDestination ? service.cta?.label ?? "Conocer más" : "Consultar";
          const href = service.slug === "wifi-power-mesh"
            ? "/noticias/wifi-power-mesh-mas-cobertura-wi-fi-para-tu-hogar"
            : service.hasDetailPage
              ? `/servicios/${group.slug}/${service.slug}`
              : hasOwnDestination ? service.href! : getServiceContactHref("hogar");

          return (
            <article className={styles.card} id={index === 0 ? group.slug : service.slug} aria-labelledby={`home-service-${service.slug}`} key={service.slug}>
              <div className={styles.image}>
                <Image alt={visual.alt} src={`/images/hogar/servicios/${visual.image}`} fill sizes="(min-width: 1280px) 592px, (min-width: 768px) 46vw, 100vw" />
              </div>
              <div className={styles.body}>
                <p className={styles.category}>{visual.category}</p>
                <h3 id={`home-service-${service.slug}`}>{service.title}</h3>
                <p className={styles.description}>{service.slug === "wifi-power-mesh" ? service.shortDescription.replace("Wi-Fi", "WiFi") : service.shortDescription}</p>
                <Link className={styles.link} href={href} aria-label={`${label}: ${service.title}`}>
                  {label}<ArrowRight aria-hidden="true" size={18} strokeWidth={1.75} />
                </Link>
              </div>
            </article>
          );
        }))}
      </div>
    </div>
  );
}
