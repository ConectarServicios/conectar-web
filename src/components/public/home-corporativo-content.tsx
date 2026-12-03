import { Check, Network, Server, ShieldCheck, type LucideIcon } from "lucide-react";

import { CorporateComparisonSection } from "@/components/public/corporate-comparison-section";
import { CorporateConnectivitySection } from "@/components/public/corporate-connectivity-section";
import { CorporateInfrastructureSection } from "@/components/public/corporate-infrastructure-section";
import { CorporateProcessSection } from "@/components/public/corporate-process-section";
import { CorporateSecuritySection } from "@/components/public/corporate-security-section";
import { CorporateSectorsSection } from "@/components/public/corporate-sectors-section";
import { CorporateTrustSection } from "@/components/public/corporate-trust-section";

const benefits = ["Una sola factura", "Un solo contacto técnico", "Escalás sin migrar"];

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
        className="scroll-mt-20 bg-[#F7F9FC] py-16 sm:py-20"
        id="servicios"
      >
        <div className="public-container">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-black tracking-[0.18em] text-[#176B70] uppercase">
              POR QUÉ CONECTAR
            </p>
            <h2
              className="font-display mt-3 text-3xl leading-[1.12] font-bold tracking-[-0.035em] text-[#0B2B35] text-balance sm:text-4xl lg:text-5xl"
              id="corporate-integrated-it-title"
            >
              Toda tu IT integrada.
            </h2>
            <p className="mt-4 text-base leading-7 text-slate-600 text-balance sm:text-lg">
              Tres soluciones. Un único proveedor tecnológico.
            </p>
          </div>

          <ul className="mt-8 grid auto-rows-fr list-none gap-5 md:grid-cols-3 lg:mt-10 lg:gap-6">
            {layers.map(({ title, description, icon: Icon }) => (
              <li className="flex h-full min-w-0 flex-col items-center rounded-2xl border border-[#176B70]/20 bg-white p-6 text-center shadow-sm shadow-[#0B2B35]/5 sm:p-7" key={title}>
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#EAF4F3] text-[#176B70]" aria-hidden="true">
                  <Icon size={25} strokeWidth={1.75} />
                </span>
                <h3 className="font-display mt-4 text-xl font-bold tracking-[-0.025em] text-[#0B2B35]">{title}</h3>
                <p className="mt-2 max-w-xs text-base leading-7 text-slate-600 text-balance">{description}</p>
              </li>
            ))}
          </ul>

          <ul className="mt-6 flex list-none flex-col gap-4 rounded-2xl bg-[#0B2B35] p-5 text-white sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-8 sm:p-6 lg:mt-8">
            {benefits.map((benefit) => (
              <li className="flex min-w-0 items-center gap-3 text-sm leading-6 font-bold" key={benefit}>
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#176B70] text-white" aria-hidden="true">
                  <Check size={13} strokeWidth={2.5} />
                </span>
                {benefit}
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
