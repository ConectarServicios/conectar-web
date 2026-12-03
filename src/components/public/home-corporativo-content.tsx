import { Headset, Network, ReceiptText, Server, ShieldCheck, TrendingUp, type LucideIcon } from "lucide-react";

import { CorporateComparisonSection } from "@/components/public/corporate-comparison-section";
import { CorporateConnectivitySection } from "@/components/public/corporate-connectivity-section";
import { CorporateInfrastructureSection } from "@/components/public/corporate-infrastructure-section";
import { CorporateProcessSection } from "@/components/public/corporate-process-section";
import { CorporateSecuritySection } from "@/components/public/corporate-security-section";
import { CorporateSectorsSection } from "@/components/public/corporate-sectors-section";
import { CorporateTrustSection } from "@/components/public/corporate-trust-section";
import styles from "./corporate-ecosystem.module.css";

const benefits = [
  { title: "Una sola factura", description: "Gestión simplificada.", icon: ReceiptText },
  { title: "Un solo contacto técnico", description: "Atención centralizada.", icon: Headset },
  { title: "Escalás sin migrar", description: "Crecimiento continuo.", icon: TrendingUp },
];

const layers: ReadonlyArray<{
  title: string;
  description: string;
  icon: LucideIcon;
}> = [
  {
    title: "Conectividad",
    description: "Fibra, enlaces e interconexión de sucursales",
    icon: Network,
  },
  {
    title: "Infraestructura",
    description: "Nube ConectarCloud, servidores y almacenamiento",
    icon: Server,
  },
  {
    title: "Seguridad",
    description: "Firewall, VPN y monitoreo gestionado",
    icon: ShieldCheck,
  },
];

export function HomeCorporativoContent() {
  return (
    <>
      <section
        aria-labelledby="corporate-integrated-it-title"
        className="scroll-mt-20 bg-[var(--corporate-white)] py-16 sm:py-20"
        id="servicios"
      >
        <div className="public-container">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-black tracking-[0.18em] text-[var(--corporate-deep)] uppercase">
              POR QUÉ CONECTAR
            </p>
            <h2
              className="font-display mt-3 text-3xl leading-[1.12] font-bold tracking-[-0.035em] text-[var(--corporate-night)] text-balance sm:text-4xl lg:text-5xl"
              id="corporate-integrated-it-title"
            >
              Toda tu IT{" "}<span className={styles.titleAccent}>integrada.</span>
            </h2>
            <p className="mt-4 text-base leading-7 text-slate-600 text-balance sm:text-lg">
              Tres soluciones. Un único proveedor tecnológico.
            </p>
          </div>

          <div className={styles.ecosystem}>
            <div className={styles.core}>
              <h3 className={styles.coreTitle}>Conectar Servicios</h3>
              <p className={styles.coreDescription}>Tu socio tecnológico.</p>
            </div>
            <div className={styles.connections} aria-hidden="true">
              {[
                { position: styles.branchLeft, path: "M100 0 C100 48 0 44 0 100" },
                { position: styles.branchCenter, path: "M50 0 V100" },
                { position: styles.branchRight, path: "M0 0 C0 48 100 44 100 100" },
              ].map(({ position, path }) => (
                <svg className={position} key={position} viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
                  <path className={styles.fiber} d={path} />
                  <path className={styles.pulse} d={path} pathLength={1} />
                </svg>
              ))}
            </div>
            <ul className="grid auto-rows-fr list-none gap-5 md:grid-cols-3 lg:gap-6">
              {layers.map(({ title, description, icon: Icon }) => (
                <li className={`${styles.solution} flex h-full min-w-0 flex-col items-center rounded-2xl border border-[var(--corporate-border)] bg-white p-6 text-center shadow-sm shadow-slate-950/5 sm:p-7`} key={title}>
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[var(--corporate-ice)] text-[var(--corporate-deep)]" aria-hidden="true">
                    <Icon size={25} strokeWidth={1.75} />
                  </span>
                  <h3 className="font-display mt-4 text-xl font-bold tracking-[-0.025em] text-[var(--corporate-night)]">{title}</h3>
                  <p className="mt-2 max-w-xs text-base leading-7 text-slate-600 text-balance">{description}</p>
                </li>
              ))}
            </ul>
          </div>

          <ul className="mt-6 grid list-none divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-[image:var(--corporate-dark-gradient)] px-5 py-1 text-left md:grid-cols-3 md:divide-x md:divide-y-0 md:px-2 md:py-4 lg:mt-8">
            {benefits.map(({ title, description, icon: Icon }) => (
              <li className="flex min-w-0 items-center gap-3 px-3 py-3 sm:px-4 md:py-1 lg:px-6" key={title}>
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[color:color-mix(in_srgb,var(--corporate-sky)_12%,transparent)] text-[var(--corporate-cyan)]" aria-hidden="true">
                  <Icon size={20} strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-base leading-6 font-semibold text-white">{title}</h3>
                  <p className="mt-0.5 text-sm leading-5 text-[color:color-mix(in_srgb,var(--corporate-sky)_65%,var(--corporate-white))]">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <CorporateConnectivitySection />
      <CorporateInfrastructureSection />
      <CorporateSecuritySection />
      <CorporateComparisonSection />
      <CorporateProcessSection />
      <CorporateSectorsSection />
      <CorporateTrustSection />
    </>
  );
}
