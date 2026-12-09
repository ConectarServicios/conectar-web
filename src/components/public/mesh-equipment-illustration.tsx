import styles from "./mesh-news-article.module.css";

export function MeshEquipmentIllustration({ count, className = "" }: Readonly<{ count: number; className?: string }>) {
  return (
    <div
      className={`${styles.equipmentGroup} ${className}`}
      role="img"
      aria-label={`Representación genérica ilustrativa de ${count} ${count === 1 ? "equipo Mesh" : "equipos Mesh"}`}
    >
      {Array.from({ length: count }, (_, index) => (
        <svg key={index} aria-hidden="true" viewBox="0 0 80 110" fill="none">
          <path d="M23 13a25 25 0 0 1 34 0M30 20a15 15 0 0 1 20 0" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="16" y="30" width="48" height="66" rx="12" fill="white" stroke="currentColor" strokeWidth="2" />
          <path d="M17 80h46M25 96v4h30v-4" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="40" cy="68" r="2.5" fill="var(--color-home-accent-strong)" />
          <path d="M30 88h20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ))}
    </div>
  );
}
