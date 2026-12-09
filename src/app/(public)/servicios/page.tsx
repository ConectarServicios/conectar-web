import type { Metadata } from "next";
import { Suspense } from "react";

import { CorporateServicesCatalog } from "@/components/public/corporate-services-catalog";
import { HomeServicesCatalog } from "@/components/public/home-services-catalog";
import { ServiceCatalogSwitcher } from "@/components/public/service-catalog-switcher";
import {
  getPublicServiceGroupsBySegment,
  getCorporateExplorerServicesByGroup,
  getServiceContactHref,
} from "@/data/services/queries";
import type { ServiceSegment } from "@/data/services/types";

export const metadata: Metadata = {
  title: "Servicios | Conectar Servicios",
  description:
    "Soluciones de conectividad, seguridad, infraestructura y tecnología para hogares, empresas y organizaciones.",
  alternates: { canonical: "/servicios" },
};

const segments: readonly {
  slug: ServiceSegment;
  title: string;
  description: string;
}[] = [
  {
    slug: "hogar",
    title: "Hogar",
    description:
      "Conectividad, seguridad y entretenimiento para disfrutar tu casa con tranquilidad.",
  },
  {
    slug: "corporativo",
    title: "Corporativo",
    description:
      "Soluciones integrales para acompañar la operación de empresas y organizaciones.",
  },
];


export default function ServicesCatalogPage() {
  const corporateGroups = getPublicServiceGroupsBySegment("corporativo").map(group => ({
    slug: group.slug,
    title: group.slug === "seguridad-gestionada" ? "Seguridad" : group.title,
    icon: group.icon,
    services: getCorporateExplorerServicesByGroup(group.slug),
    contactHref: getServiceContactHref("corporativo"),
  }));
  const panels = segments.map((segment) => {
    const groups = getPublicServiceGroupsBySegment(segment.slug);
    return {
      slug: segment.slug,
      title: segment.title,
      description: segment.description,
      groupIds: groups.map((group) => group.slug),
      content: segment.slug === "corporativo" ? <CorporateServicesCatalog groups={corporateGroups} /> : <HomeServicesCatalog />,
    };
  });

  return (
    <main className="bg-[#F7F9FC]">
      <Suspense fallback={<p className="public-container py-8 text-slate-600" role="status">Cargando catálogo de servicios…</p>}>
        <ServiceCatalogSwitcher panels={panels} />
      </Suspense>
    </main>
  );
}
