import Image from "next/image";
import { House, Network, Wifi } from "lucide-react";

import { MeshOptionsLink, MeshPricingSection } from "@/components/public/mesh-pricing-section";
import type { NewsItem } from "@/types/news";
import styles from "./mesh-news-article.module.css";

export function MeshNewsArticle({
  item,
  image,
}: Readonly<{ item: NewsItem; image: string | null }>) {
  const paragraphs = item.content.split(/\r?\n\s*\r?\n/).filter(paragraph => paragraph.trim());

  return (
    <main data-public-page="power-mesh">
      <article>
        <header className={styles.hero}>
          <div className="public-container">
            <div className={image ? styles.heroGrid : styles.heroText}>
              <div className="min-w-0">
                <p className={styles.heroEyebrow}>WiFi Power Mesh</p>
                <h1 className={styles.heroTitle}>
                  Más cobertura.<br />
                  <span className={styles.accent}>Mejor conexión en todo tu hogar.</span>
                </h1>
                <p className={styles.heroDescription}>Ampliá la cobertura de tu Wi-Fi y disfrutá de una conexión más estable en distintos ambientes de tu casa.</p>
                <MeshOptionsLink />
              </div>
              {image && (
                <div className="relative aspect-[16/9] min-w-0 overflow-hidden rounded-2xl border border-[#D7E4F2]/25 bg-[#315C88]/20">
                  <Image
                    alt={`Portada de ${item.title}`}
                    className="object-cover"
                    fill
                    priority
                    sizes="(min-width: 1024px) 45vw, 100vw"
                    src={image}
                  />
                </div>
              )}
            </div>
          </div>
        </header>
        <section className={styles.technology} aria-labelledby="mesh-technology-title">
          <div className="public-container">
            <p className={styles.eyebrow}>Tecnología Mesh</p>
            <h2 className={styles.heading} id="mesh-technology-title">
              Una sola red.<br /><span className={styles.accent}>Más ambientes conectados.</span>
            </h2>
            <p className={styles.intro}>Los equipos Power Mesh trabajan en conjunto para extender la cobertura Wi-Fi a diferentes sectores y plantas de tu vivienda.</p>
            <ul className={styles.benefits} aria-label="Beneficios de la tecnología Mesh">
              <li><House aria-hidden="true" size={28} strokeWidth={1.75} /><h3>Mayor cobertura</h3><p>Llegá a los ambientes más alejados.</p></li>
              <li><Network aria-hidden="true" size={28} strokeWidth={1.75} /><h3>Una red integrada</h3><p>Equipos que trabajan en conjunto.</p></li>
              <li><Wifi aria-hidden="true" size={28} strokeWidth={1.75} /><h3>Conexión más estable</h3><p>Ideal para viviendas amplias y de varias plantas.</p></li>
            </ul>
            {(item.excerpt || paragraphs.length > 0) && (
              <div className={styles.editorial}>
                <h3>{item.title}</h3>
                {item.excerpt && <p className={styles.editorialExcerpt}>{item.excerpt}</p>}
                <div className={styles.editorialBody}>
                  {paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
                </div>
              </div>
            )}
          </div>
        </section>
        <MeshPricingSection />
      </article>
    </main>
  );
}
