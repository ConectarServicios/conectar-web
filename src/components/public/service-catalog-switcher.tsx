"use client";

import { useEffect, useRef } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Check } from "lucide-react";
import { useServiceCatalogFragment } from "./use-service-catalog-fragment";
import corporateStyles from "./corporate-palette.module.css";
import styles from "./service-catalog-switcher.module.css";
import type { ServiceSegment } from "@/data/services/types";

type CatalogPanel = Readonly<{
  slug: ServiceSegment;
  title: string;
  description: string;
  groupIds: readonly string[];
  content: ReactNode;
}>;

export function ServiceCatalogSwitcher({ panels }: Readonly<{ panels: readonly CatalogPanel[] }>) {
  const searchParams = useSearchParams();
  const fragment = useServiceCatalogFragment();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const requested = searchParams.get("tipo");
  const fragmentPanel = panels.find((panel) =>
    panel.groupIds.includes(fragment) || fragment === panel.slug || fragment === `${panel.slug}-title`,
  );
  const active = requested === "hogar" || requested === "corporativo"
    ? requested
    : fragmentPanel?.slug ?? "hogar";

  useEffect(() => {
    if (!fragment) return;
    document.getElementById(fragment)?.scrollIntoView({ block: "start" });
  }, [fragment, active]);

  function selectSegment(segment: ServiceSegment) {
    if (searchParams.get("tipo") === segment && !fragment) return;
    const url = new URL(window.location.href);
    url.searchParams.set("tipo", segment);
    url.hash = "";
    window.history.pushState(null, "", `${url.pathname}${url.search}`);
    if (fragment) window.dispatchEvent(new HashChangeEvent("hashchange"));
  }

  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    const index = panels.findIndex((panel) => panel.slug === active);
    let next: number;
    switch (event.key) {
      case "ArrowRight": next = (index + 1) % panels.length; break;
      case "ArrowLeft": next = (index - 1 + panels.length) % panels.length; break;
      case "Home": next = 0; break;
      case "End": next = panels.length - 1; break;
      default: return;
    }
    event.preventDefault();
    selectSegment(panels[next].slug);
    tabs.current[next]?.focus();
  }

  const corporate = active === "corporativo";

  return (
    <div className={corporateStyles.palette} data-services-segment={active}>
      <header className={styles.header}>
        <div className="public-container">
          <p className={styles.eyebrow}>{corporate ? "Servicios corporativos" : "Servicios Hogar"}</p>
          <h1 className="font-display mt-3 text-3xl leading-tight font-bold tracking-tight text-balance sm:text-4xl">
            {corporate ? <>Soluciones tecnológicas para tu <span className={styles.accent}>empresa.</span></> : "Todo lo que necesitás para tu hogar."}
          </h1>
          <p className={styles.description}>
            {corporate ? "Conectividad, infraestructura y seguridad desde un único proveedor." : "Conectividad, seguridad y entretenimiento para disfrutar tu casa."}
          </p>
        </div>
      </header>
      <div className="public-container py-8 sm:py-10">
        <div className={styles.segmentSwitch} role="tablist" aria-label="Tipo de servicios" onKeyDown={handleKeys}>
          {panels.map((panel, index) => (
            <button
              aria-controls={"services-panel-" + panel.slug}
              aria-selected={active === panel.slug}
              className={[styles.segmentTab, active === panel.slug ? panel.slug === "corporativo" ? corporateStyles.segmentActive : "home-gradient text-[#031d19]" : ""].filter(Boolean).join(" ")}
              id={"services-tab-" + panel.slug}
              key={panel.slug}
              onClick={() => selectSegment(panel.slug)}
              ref={(element) => { tabs.current[index] = element; }}
              role="tab"
              tabIndex={active === panel.slug ? 0 : -1}
              type="button"
            >
              <Check aria-hidden="true" className={active === panel.slug ? "" : "invisible"} size={16} />
              {panel.title}
            </button>
          ))}
        </div>
        {panels.map((panel) => (
          <section
            aria-labelledby={"services-tab-" + panel.slug}
            className="mt-8 min-w-0"
            hidden={active !== panel.slug}
            id={"services-panel-" + panel.slug}
            key={panel.slug}
            role="tabpanel"
          >
            {panel.content}
          </section>
        ))}
      </div>
    </div>
  );
}
