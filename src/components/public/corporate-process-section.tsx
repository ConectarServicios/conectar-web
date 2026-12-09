import { ClipboardList, Headset, Network, ScanSearch } from "lucide-react";

import titleStyles from "@/components/public/corporate-ecosystem.module.css";
import styles from "./corporate-process-section.module.css";

const steps = [
  { title: "Diagnóstico", description: "Relevamos tu infraestructura actual, necesidades y objetivos.", icon: ScanSearch },
  { title: "Propuesta", description: "Diseñamos una solución a medida con alcance y costos claros.", icon: ClipboardList },
  { title: "Implementación", description: "Ejecutamos la puesta en marcha sin frenar tu operación.", icon: Network },
  { title: "Soporte y monitoreo", description: "Acompañamiento continuo, con monitoreo y guardia.", icon: Headset },
] as const;

const commitments = [
  { value: "24/7", label: "Monitoreo de infraestructura" },
  { value: "Local", label: "Soporte en Sunchales" },
  { value: "AR", label: "Tus datos en Argentina" },
  { value: "SLA", label: "Tiempos de respuesta acordados" },
] as const;

export function CorporateProcessSection() {
  return (
    <section aria-labelledby="corporate-process-title" className="border-y border-slate-200 bg-slate-50 py-16 sm:py-20">
      <div className="public-container">
        <div className="max-w-3xl lg:max-w-none">
          <p className="text-xs font-black tracking-[0.2em] text-corporate-accent-strong uppercase sm:text-sm">Cómo trabajamos</p>
          <h2 className="font-display mt-4 text-3xl leading-[1.12] font-bold tracking-[-0.035em] text-brand-navy text-balance sm:text-4xl lg:text-5xl" id="corporate-process-title">
            De la consulta a la <span className={titleStyles.titleAccent}>operación</span>
          </h2>
        </div>

        <ol className={styles.timeline} role="list">
          {steps.map(({ title, description, icon: Icon }, index) => (
            <li className={styles.step} key={title}>
              {index < steps.length - 1 && (
                <span aria-hidden="true" className={styles.connector}>
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
                    <path className={styles.vertical} d="M50 0 V100" pathLength={1} />
                    <path className={styles.horizontal} d="M0 50 H100" pathLength={1} />
                    <path className={styles.vertical + " " + styles.pulse} d="M50 0 V100" pathLength={1} style={{ animationDelay: index * 2 + "s" }} />
                    <path className={styles.horizontal + " " + styles.pulse} d="M0 50 H100" pathLength={1} style={{ animationDelay: index * 2 + "s" }} />
                  </svg>
                </span>
              )}
              <span aria-hidden="true" className={"font-display " + styles.node}>{String(index + 1).padStart(2, "0")}</span>
              <h3 className={"font-display " + styles.stepTitle}>
                <Icon aria-hidden="true" className={styles.stepIcon} size={20} strokeWidth={1.75} />
                <span>{title}</span>
              </h3>
              <p className={styles.description}>{description}</p>
            </li>
          ))}
        </ol>

        <dl className={styles.commitments}>
          {commitments.map(({ value, label }) => (
            <div className={styles.commitment} key={value}>
              <dt className="font-display text-xl font-bold tracking-[-0.04em] sm:text-2xl">{value}</dt>
              <dd>{label}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
