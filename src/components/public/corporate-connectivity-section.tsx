import { CorporateServiceExplorer } from "@/components/public/corporate-service-explorer";
import titleStyles from "@/components/public/corporate-ecosystem.module.css";
import { getCorporateServicesByGroup } from "@/data/services/queries";

const services = getCorporateServicesByGroup("conectividad");

const serviceImages: Record<string, string> = {
  "internet-corporativo": "internet-corporativo.webp",
  "internet-simetrico": "internet-simetrico.webp",
  "telefonia-ip": "telefonia-ip.webp",
  "interconexion-sucursales": "interconexion-sucursales.webp",
  "enlaces-punto-a-punto": "enlaces-punto-a-punto.webp",
  "redes-cableado-estructurado": "cableado-estructurado.webp",
  "wifi-empresarial": "wifi-empresarial.webp",
  "redes-opticas-ftth": "redes-opticas.webp",
  "medicion-certificacion": "medicion-certificacion.webp",
};

export function CorporateConnectivitySection() {
  return (
    <section
      aria-labelledby="corporate-connectivity-title"
      className="bg-slate-50 py-16 sm:py-20 lg:py-20"
    >
      <div className="public-container">
        <div className="max-w-3xl">
          <p className="text-xs font-black tracking-[0.2em] text-corporate-accent-strong uppercase sm:text-sm">
            Conectividad para empresas
          </p>
          <h2
            className="font-display mt-4 text-3xl leading-[1.12] font-bold tracking-[-0.035em] text-brand-navy text-balance sm:text-4xl lg:text-5xl"
            id="corporate-connectivity-title"
          >
            Red, fibra e{" "}<span className={titleStyles.titleAccent}>interconexión</span>
          </h2>
        </div>

        <CorporateServiceExplorer
          contactHref="#contacto"
          id="corporate-connectivity"
          imageSizes="(min-width: 1280px) 530px, (min-width: 1024px) 45vw, 100vw"
          label="Servicios de conectividad"
          services={services.map(({ slug, title, shortDescription, icon }) => ({
            slug, title, shortDescription, icon,
            image: "/images/corporativo/conectividad/" + serviceImages[slug],
          }))}
        />
      </div>
    </section>
  );
}
