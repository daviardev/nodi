interface BrandLogoProps {
  className?: string
}

/** Símbolo de Nodi (Anexo B) reutilizable en el workspace. */
export function BrandLogo({ className }: BrandLogoProps) {
  return (
    <svg className={className} viewBox="0 0 52 52" fill="none" aria-hidden="true" focusable="false">
      <rect x="16" y="2" width="20" height="13" rx="3.5" fill="var(--nodi-ink)" />
      <rect x="2" y="24" width="18" height="12" rx="3" fill="var(--nodi-ink)" />
      <rect x="32" y="24" width="18" height="12" rx="3" fill="var(--nodi-ink)" />
      <line
        x1="26"
        y1="15"
        x2="26"
        y2="22"
        stroke="var(--nodi-ink)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <line
        x1="26"
        y1="22"
        x2="11"
        y2="24"
        stroke="var(--nodi-ink)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <line
        x1="26"
        y1="22"
        x2="41"
        y2="24"
        stroke="var(--nodi-ink)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="11" cy="42" r="3" fill="var(--nodi-brand)" />
      <circle cx="41" cy="42" r="3" fill="var(--nodi-brand)" />
      <line
        x1="11"
        y1="36"
        x2="11"
        y2="39"
        stroke="var(--nodi-ink)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <line
        x1="41"
        y1="36"
        x2="41"
        y2="39"
        stroke="var(--nodi-ink)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}
