import { CorporateServiceExplorer } from "@/components/public/corporate-service-explorer";
import titleStyles from "@/components/public/corporate-ecosystem.module.css";
import { getCorporateServicesByGroup } from "@/data/services/queries";

const services = getCorporateServicesByGroup("infraestructura");

// Definitive image associated with each catalog service.
const serviceImages: Record<string, string> = {
  "conectar-cloud": "/images/corporativo/infraestructura/conectarcloud.webp",
  "vps-servidores-virtuales": "/images/corporativo/infraestructura/vps-servidores-virtuales.webp",
  "servidores-administrados": "/images/corporativo/infraestructura/servidores-administrados.webp",
  "storage-backup": "/images/corporativo/infraestructura/storage-backup.webp",
  housing: "/images/corporativo/infraestructura/housing.webp",
  "dominios-dns-correo": "/images/corporativo/infraestructura/dominios-dns-correo.webp",
};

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
          services={services.map(({ slug, title, shortDescription, icon }) => ({
            slug, title, shortDescription, icon,
            image: serviceImages[slug],
          }))}
        />
      </div>
    </section>
  );
}
