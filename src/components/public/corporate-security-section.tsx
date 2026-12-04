import { CorporateServiceExplorer } from "@/components/public/corporate-service-explorer";
import titleStyles from "@/components/public/corporate-ecosystem.module.css";
import { getCorporateServicesByGroup } from "@/data/services/queries";

const services = getCorporateServicesByGroup("seguridad-gestionada");

// Definitive image associated with each catalog service.
const serviceImages: Record<string, string> = {
  "monitoreo-seguridad-24-7": "/images/corporativo/seguridad/monitoreo-seguridad.webp",
  "firewall-gestionado": "/images/corporativo/seguridad/firewall-gestionado.webp",
  "vpn-corporativa": "/images/corporativo/seguridad/vpn-corporativa.webp",
  "soluciones-a-medida": "/images/corporativo/seguridad/soluciones-a-medida.webp",
};

export function CorporateSecuritySection() {
  return (
    <section
      aria-labelledby="corporate-security-title"
      className="border-y border-slate-200 bg-slate-50 py-16 sm:py-20 lg:py-20"
    >
      <div className="public-container">
        <div className="max-w-3xl lg:max-w-none">
          <p className="text-xs font-black tracking-[0.2em] text-corporate-accent-strong uppercase sm:text-sm">
            Seguridad gestionada
          </p>
          <h2
            className="font-display mt-4 text-3xl leading-[1.12] font-bold tracking-[-0.035em] text-brand-navy text-balance sm:text-4xl lg:text-5xl"
            id="corporate-security-title"
          >
            Protección, monitoreo{" "}<span className={titleStyles.titleAccent}>y respuesta</span>
          </h2>
        </div>

        <CorporateServiceExplorer
          contactHref="#contacto"
          id="corporate-security"
          imageSizes="(min-width: 1280px) 530px, (min-width: 1024px) 45vw, 100vw"
          label="Servicios de seguridad gestionada"
          services={services.map(({ slug, title, shortDescription, icon }) => ({
            slug, title, shortDescription, icon,
            image: serviceImages[slug],
          }))}
        />
      </div>
    </section>
  );
}
