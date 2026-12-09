import Image from "next/image";

import titleStyles from "@/components/public/corporate-ecosystem.module.css";
import styles from "./corporate-sectors-section.module.css";

const sectors = [
  {
    name: "Agroindustria y lácteo",
    iconSrc: "/brand/corporate-sectors/agro.svg",
  },
  {
    name: "Comercio y PyME",
    iconSrc: "/brand/corporate-sectors/commerce.svg",
  },
  {
    name: "Cooperativas y mutuales",
    iconSrc: "/brand/corporate-sectors/cooperatives.svg",
  },
  {
    name: "Salud",
    iconSrc: "/brand/corporate-sectors/health.svg",
  },
  {
    name: "Estudios y profesionales",
    iconSrc: "/brand/corporate-sectors/professionals.svg",
  },
] as const;

const technologies = [
  {
    name: "Linux",
    logoSrc: "/brand/technology/linux.svg",
  },
  {
    name: "Windows Server",
    logoSrc: "/brand/technology/windows-server.svg",
  },
  {
    name: "Cisco",
    logoSrc: "/brand/technology/cisco.svg",
  },
  {
    name: "VMware",
    logoSrc: "/brand/technology/vmware.svg",
  },
  {
    name: "Wazuh",
    logoSrc: "/brand/technology/wazuh.svg",
  },
  {
    name: "Hikvision",
    logoSrc: "/brand/technology/hikvision.svg",
  },
{
  name: "Datacom",
  logoSrc: "/brand/technology/datacom.png",
},
  {
    name: "ZTE",
    logoSrc: "/brand/technology/zte.svg",
  },
  {
    name: "Huawei",
    logoSrc: "/brand/technology/huawei.svg",
  },
  {
  name: "Zhone",
  logoSrc: "/brand/technology/zhone.svg",
},
] as const;

export function CorporateSectorsSection() {
  return (
    <>
      <section aria-labelledby="corporate-sectors-title" className="bg-white py-16 sm:py-20">
        <div className="public-container">
          <div className="max-w-3xl lg:max-w-none">
            <p className="text-xs font-black tracking-[0.2em] text-corporate-accent-strong uppercase sm:text-sm">Experiencia regional</p>
            <h2 className="font-display mt-4 text-3xl leading-[1.12] font-bold tracking-[-0.035em] text-brand-navy text-balance sm:text-4xl lg:text-5xl" id="corporate-sectors-title">
              Tecnología para cada <span className={titleStyles.titleAccent}>sector</span>.
            </h2>
            <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600">
              Acompañamos operaciones con necesidades diversas, integrando tecnología y soporte con una mirada cercana.
            </p>
          </div>
          <ul className={styles.sectors} role="list">
            {sectors.map(({ iconSrc, name }) => (
              <li className={styles.sector} key={name}>
                <Image alt="" aria-hidden="true" className={styles.sectorIcon} height={64} src={iconSrc} unoptimized width={64} />
                <span className="font-display text-sm leading-6 font-semibold text-[var(--corporate-night)] sm:text-base">{name}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="corporate-technology-title" className="bg-[var(--corporate-white)] py-16 sm:py-20">
        <div className="public-container">
          <div className="mx-auto max-w-3xl text-center lg:max-w-none">
            <p className="text-xs font-black tracking-[0.2em] text-corporate-accent-strong uppercase sm:text-sm">Tecnología</p>
            <h2 className="font-display mt-4 text-3xl leading-[1.12] font-bold tracking-[-0.035em] text-brand-navy text-balance sm:text-4xl lg:text-5xl" id="corporate-technology-title">
              Tecnología con la que <span className={titleStyles.titleAccent}>trabajamos</span>.
            </h2>
            <p className="mx-auto mt-4 max-w-3xl text-base leading-7 text-slate-600">
              Integramos conectividad, infraestructura y seguridad utilizando tecnologías probadas y administradas por nuestro equipo.
            </p>
          </div>
          <ul className={styles.logos} role="list">
            {technologies.map(({ logoSrc, name }) => (
              <li className={styles.brand} key={name}>
                <Image alt={name} className={styles.logo} height={56} src={logoSrc} width={160} />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
