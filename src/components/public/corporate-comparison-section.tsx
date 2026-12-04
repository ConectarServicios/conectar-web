import { Check } from "lucide-react";

import titleStyles from "@/components/public/corporate-ecosystem.module.css";
import styles from "./corporate-comparison-section.module.css";

const comparisonRows = [
  {
    topic: "Atención",
    traditional: "Mesa remota, con demoras",
    conectar: "Local, en Sunchales, con guardia",
  },
  {
    topic: "Alcance",
    traditional: "Solo conectividad o solo servidores",
    conectar: "Conectividad + infraestructura + seguridad",
  },
  {
    topic: "Tus datos",
    traditional: "Alojados en el exterior",
    conectar: "En Argentina, control total",
  },
  {
    topic: "Contratación",
    traditional: "Rígida, cambiás de proveedor para crecer",
    conectar: "Escalás sin cambiar de proveedor",
  },
  {
    topic: "Tráfico",
    traditional: "Facturación por tráfico consumido",
    conectar: "Sin cargo por tráfico",
  },
  {
    topic: "Ampliar recursos",
    traditional: "Cada aumento se cotiza y demora",
    conectar: "Ampliás cuando lo necesitás, sin costo inmediato",
  },
  {
    topic: "Experiencia web",
    traditional: "Sitios y trámites anticuados",
    conectar: "Autogestión online y respuesta directa",
  },
] as const;

function ConectarValue({ children }: Readonly<{ children: string }>) {
  return (
    <span className={styles.value}>
      <span aria-hidden="true" className={styles.check}>
        <Check size={12} strokeWidth={3} />
      </span>
      <span>{children}</span>
    </span>
  );
}

export function CorporateComparisonSection() {
  return (
    <section
      aria-labelledby="corporate-comparison-title"
      className="bg-white py-16 sm:py-20 lg:py-20"
    >
      <div className="public-container">
        <div className="max-w-3xl lg:max-w-none">
          <p className="text-xs font-black tracking-[0.2em] text-corporate-accent-strong uppercase sm:text-sm">
            Por qué elegirnos
          </p>
          <h2
            className="font-display mt-4 text-3xl leading-[1.12] font-bold tracking-[-0.035em] text-brand-navy text-balance sm:text-4xl lg:text-5xl"
            id="corporate-comparison-title"
          >
            La diferencia de <span className={titleStyles.titleAccent}>elegir Conectar.</span>
          </h2>
        </div>

        <div
          aria-labelledby="corporate-comparison-title"
          className={styles.frame}
          role="region"
          tabIndex={0}
        >
          <table className={styles.table}>
            <caption className="sr-only">
              Comparación entre un proveedor tradicional y Conectar Servicios
            </caption>
            <colgroup>
              <col className={styles.topicColumn} />
              <col className={styles.traditionalColumn} />
              <col className={styles.conectarColumn} />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">Tema</th>
                <th scope="col">Proveedor tradicional</th>
                <th className={styles.conectar} scope="col">Conectar Servicios</th>
              </tr>
            </thead>
            <tbody>
              {comparisonRows.map((row) => (
                <tr key={row.topic}>
                  <th scope="row">{row.topic}</th>
                  <td>{row.traditional}</td>
                  <td className={styles.conectar}>
                    <ConectarValue>{row.conectar}</ConectarValue>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
