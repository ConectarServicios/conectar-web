"use client";

import { useRef, useState, type KeyboardEvent } from "react";

import { CorporateServiceExplorer } from "@/components/public/corporate-service-explorer";
import { ServiceCatalogIcon } from "@/components/public/service-catalog-icon";
import { useServiceCatalogFragment } from "@/components/public/use-service-catalog-fragment";
import type { CorporateExplorerService, ServiceGroup, ServiceIcon } from "@/data/services/types";
import titleStyles from "./corporate-ecosystem.module.css";
import styles from "./corporate-services-catalog.module.css";

export type CorporateCatalogCategory = Readonly<{
  slug: ServiceGroup;
  title: string;
  icon: ServiceIcon;
  services: readonly CorporateExplorerService[];
  contactHref: string;
}>;

export function CorporateServicesCatalog({ groups }: Readonly<{ groups: readonly CorporateCatalogCategory[] }>) {
  const fragment = useServiceCatalogFragment();
  const initial = groups.find(group => group.slug === fragment) ?? groups[0];
  const [selection, setSelection] = useState({ fragment, slug: initial?.slug });
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const active = selection.fragment === fragment
    ? groups.find(group => group.slug === selection.slug) ?? initial
    : initial;

  if (!active) return null;

  function selectCategory(index: number) {
    setSelection({ fragment, slug: groups[index].slug });
  }

  function handleKeys(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    switch (event.key) {
      case "ArrowRight": case "ArrowDown": next = (index + 1) % groups.length; break;
      case "ArrowLeft": case "ArrowUp": next = (index - 1 + groups.length) % groups.length; break;
      case "Home": next = 0; break;
      case "End": next = groups.length - 1; break;
      default: return;
    }
    event.preventDefault();
    selectCategory(next);
    tabs.current[next]?.focus();
  }

  return (
    <div id="corporativo" className="scroll-mt-24">
      <p className="text-xs font-black tracking-[0.2em] text-[var(--corporate-deep)] uppercase">Catálogo corporativo</p>
      <h2 className="font-display mt-3 scroll-mt-24 text-2xl font-bold tracking-[-0.035em] text-[var(--corporate-night)] text-balance sm:text-3xl" id="corporativo-title">
        Explorá <span className={titleStyles.titleAccent}>nuestras soluciones.</span>
      </h2>
      <div className={styles.categories} role="tablist" aria-label="Categorías de servicios corporativos">
        {groups.map((group, index) => (
          <button
            aria-controls={group.slug}
            aria-selected={active.slug === group.slug}
            className={styles.category}
            id={"services-category-" + group.slug}
            key={group.slug}
            onClick={() => selectCategory(index)}
            onKeyDown={(event) => handleKeys(event, index)}
            ref={(element) => { tabs.current[index] = element; }}
            role="tab"
            tabIndex={active.slug === group.slug ? 0 : -1}
            type="button"
          >
            <span className={styles.icon} aria-hidden="true"><ServiceCatalogIcon icon={group.icon} size={22} /></span>
            <span className={styles.name}>{group.title}</span>
            <span className={styles.count}>{group.services.length}<span className="sr-only"> servicios</span></span>
          </button>
        ))}
      </div>
      {groups.map(group => (
        <div
          aria-labelledby={"services-category-" + group.slug}
          className="scroll-mt-24"
          hidden={active.slug !== group.slug}
          id={group.slug}
          key={group.slug}
          role="tabpanel"
        >
          {active.slug === group.slug && (
            <CorporateServiceExplorer
              contactHref={group.contactHref}
              id={"services-explorer-" + group.slug}
              imageSizes="(min-width: 1280px) 530px, (min-width: 1024px) 45vw, 100vw"
              key={group.slug}
              label={"Servicios de " + group.title}
              reversed
              services={group.services}
              variant="catalog"
            />
          )}
        </div>
      ))}
    </div>
  );
}
