"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Image, { getImageProps } from "next/image";
import { ArrowRight } from "lucide-react";

import { ServiceCatalogIcon } from "@/components/public/service-catalog-icon";
import type { CorporateExplorerService } from "@/data/services/types";
import styles from "./corporate-service-explorer.module.css";

type ExplorerService = CorporateExplorerService;
type ExplorerView = { activeIndex: number; transitionId: number; previousImage?: string };

type CorporateServiceExplorerProps = Readonly<{
  id: string;
  label: string;
  services: readonly ExplorerService[];
  imageSizes: string;
  contactHref: string;
  reversed?: boolean;
  variant?: "section" | "catalog";
}>;

export function CorporateServiceExplorer({ id, label, services, imageSizes, contactHref, reversed = false, variant = "section" }: CorporateServiceExplorerProps) {
  const [view, setView] = useState<ExplorerView>({ activeIndex: 0, transitionId: 0 });
  const [imageStatus, setImageStatus] = useState<"ready" | "loading" | "error">("ready");
  const imageElement = useRef<HTMLImageElement | null>(null);
  const pendingImage = useRef<HTMLImageElement | null>(null);
  const request = useRef(0);
  const activeIndex = view.activeIndex;
  const compact = variant === "catalog" || services.length <= 6;
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const active = services[activeIndex] ?? services[0];

  useEffect(() => () => {
    request.current++;
    pendingImage.current?.removeAttribute("src");
    pendingImage.current?.removeAttribute("srcset");
    pendingImage.current = null;
  }, []);

  if (!active) return null;

  async function selectService(index: number) {
    const version = ++request.current;
    pendingImage.current?.removeAttribute("src");
    pendingImage.current?.removeAttribute("srcset");
    pendingImage.current = null;
    if (index === activeIndex) { setImageStatus("ready"); return; }

    setImageStatus("loading");
    try {
      // Prepare only the requested responsive Next image. Keep the current view
      // until decode succeeds; a superseded request can never publish its result.
      const props = getImageProps({ src: services[index].image, alt: "", fill: true, sizes: imageSizes }).props;
      const loader = new window.Image();
      pendingImage.current = loader;
      loader.decoding = "async";
      if (props.sizes) loader.sizes = props.sizes;
      if (props.srcSet) loader.srcset = props.srcSet;
      loader.src = props.src;
      await loader.decode();
      if (version !== request.current) return;
      pendingImage.current = null;
      setView({ activeIndex: index, transitionId: version, previousImage: imageElement.current?.currentSrc || undefined });
      setImageStatus("ready");
    } catch {
      if (version !== request.current) return;
      pendingImage.current = null;
      setImageStatus("error");
    }
  }

  function finishImageTransition(version: number) {
    setView((current) => current.transitionId === version && current.previousImage
      ? { ...current, previousImage: undefined }
      : current);
  }

  function handleKeys(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    switch (event.key) {
      case "ArrowDown": next = (index + 1) % services.length; break;
      case "ArrowUp": next = (index - 1 + services.length) % services.length; break;
      case "Home": next = 0; break;
      case "End": next = services.length - 1; break;
      default: return;
    }
    event.preventDefault();
    void selectService(next);
    const nextTab = tabs.current[next];
    nextTab?.focus();
    // Keep the focused row below the taller photograph on stacked layouts.
    if (compact && window.matchMedia("(max-width: 1023px)").matches) {
      nextTab?.scrollIntoView({ block: "end", behavior: "instant" });
    }
  }

  return (
    <div className={[styles.layout, reversed ? styles.reversed : "", compact ? styles.compact : "", variant === "catalog" ? styles.catalog : ""].filter(Boolean).join(" ")}>
      <div aria-label={label} aria-orientation="vertical" className={styles.tabs} role="tablist">
        {services.map((service, index) => {
          const selected = active.slug === service.slug;
          return (
            <button
              aria-controls={`${id}-panel-${service.slug}`}
              aria-selected={selected}
              className={styles.tab}
              id={`${id}-tab-${service.slug}`}
              key={service.slug}
              onClick={() => { void selectService(index); }}
              onKeyDown={(event) => handleKeys(event, index)}
              ref={(element) => { tabs.current[index] = element; }}
              role="tab"
              tabIndex={selected ? 0 : -1}
              type="button"
            >
              <span aria-hidden="true" className={styles.rowIcon}><ServiceCatalogIcon icon={service.icon} size={22} /></span>
              <span className={styles.rowTitle}>{service.title}</span>
            </button>
          );
        })}
      </div>

      <div aria-busy={imageStatus === "loading"} className={styles.panel}>
        <div className={styles.visual} style={{ backgroundImage: view.previousImage ? 'url("' + view.previousImage + '")' : undefined }}>
          <Image
            alt=""
            className={[styles.image, view.previousImage ? styles.imageEntering : ""].join(" ")}
            fill
            key={view.transitionId}
            loading={view.transitionId === 0 ? "lazy" : "eager"}
            onAnimationEnd={() => finishImageTransition(view.transitionId)}
            onLoad={() => {
              if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) finishImageTransition(view.transitionId);
            }}
            ref={imageElement}
            sizes={imageSizes}
            src={active.image}
          />
        </div>
        <div className={styles.content}>
          <div className={styles.details}>
            {services.map((service) => {
              const selected = active.slug === service.slug;
              return (
                <div
                  aria-hidden={!selected}
                  aria-labelledby={`${id}-tab-${service.slug}`}
                  className={`${styles.detail} ${selected ? styles.detailActive : ""}`}
                  id={`${id}-panel-${service.slug}`}
                  inert={!selected}
                  key={service.slug}
                  role="tabpanel"
                  tabIndex={selected ? 0 : -1}
                >
                  <h3 className={styles.title}>{service.title}</h3>
                  <p className={styles.description}>{service.shortDescription}</p>
                </div>
              );
            })}
          </div>
          <a className={styles.contact} href={contactHref}>
            Hablar con un asesor <ArrowRight aria-hidden="true" size={18} />
          </a>
        </div>
      </div>

      <p aria-atomic="true" className="sr-only" role="status">
        {imageStatus === "error" ? "No se pudo cargar la imagen. Volvé a seleccionar el servicio." : <>{active.title}. {active.shortDescription}</>}
      </p>
    </div>
  );
}
