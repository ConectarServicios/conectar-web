import { CorporateServiceExplorer } from "@/components/public/corporate-service-explorer";
import titleStyles from "@/components/public/corporate-ecosystem.module.css";
import { getCorporateExplorerServicesByGroup } from "@/data/services/queries";

const services = getCorporateExplorerServicesByGroup("infraestructura");

export function CorporateInfrastructureSection() {
  return (
    <section
      aria-labelledby="corporate-infrastructure-title"
      className="bg-white py-16 sm:py-20 lg:py-20"
    >
      <div className="public-container">
        <div className="max-w-3xl">
          <p className="text-xs font-black tracking-[0.2em] text-corporate-accent-strong uppercase sm:text-sm">
            Data center y servicios digitales
          </p>
          <h2
            className="font-display mt-4 text-3xl leading-[1.12] font-bold tracking-[-0.035em] text-brand-navy text-balance sm:text-4xl lg:text-5xl"
            id="corporate-infrastructure-title"
          >
            Infraestructura{" "}<span className={titleStyles.titleAccent}>física y virtual</span>
          </h2>
        </div>

        <CorporateServiceExplorer
          contactHref="#contacto"
          id="corporate-infrastructure"
          imageSizes="(min-width: 1280px) 530px, (min-width: 1024px) 45vw, 100vw"
          label="Servicios de infraestructura"
          reversed
          services={services}
        />
      </div>
    </section>
  );
}
