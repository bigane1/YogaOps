import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="text-xs font-medium uppercase tracking-[0.2em] text-[var(--terracotta)]">
      {children}
    </p>
  );
}

export function MetaPill({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex rounded-md bg-[var(--accent-soft)] px-3 py-1 text-xs text-[#4a5c44]">
      {children}
    </span>
  );
}

export function OfferCard({
  title,
  audience = "",
  description,
  meta,
  href,
  cta = "Réserver",
  variant = "secondary",
  wide = false,
  className = "",
  style,
  imageUrl,
  imageAlt,
  selected = false,
  external = false,
}: {
  /** Nom du cours, sous l'image. */
  title: string;
  /** Public, sous le nom. Vide : rien n'est affiché. */
  audience?: string;
  description: string;
  meta?: string[];
  href: string;
  cta?: string;
  variant?: "primary" | "secondary";
  wide?: boolean;
  className?: string;
  style?: CSSProperties;
  imageUrl?: string;
  imageAlt?: string;
  selected?: boolean;
  /** Lien externe (ex. WhatsApp) : ouvert dans un nouvel onglet. */
  external?: boolean;
}) {
  const btnClass =
    variant === "primary"
      ? "brand-btn brand-btn-sm"
      : "brand-btn-secondary brand-btn-sm";

  const shellClass = `offer-card h-full overflow-hidden p-0 transition-shadow hover:shadow-md ${
    wide ? "md:col-span-2" : ""
  } ${
    selected ? "ring-2 ring-[var(--brand)] ring-offset-2 ring-offset-[var(--background)]" : ""
  } ${className}`.trim();

  const buttonClass = `${btnClass} mt-auto rounded-lg px-4 py-2`;
  const button = external ? (
    <a href={href} target="_blank" rel="noreferrer noopener" className={buttonClass}>
      {cta}
    </a>
  ) : (
    <Link href={href} className={buttonClass}>
      {cta}
    </Link>
  );

  return (
    <article className={shellClass} style={style}>
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt={imageAlt ?? title}
          className="h-52 w-full object-cover"
          loading="lazy"
        />
      ) : null}
      <div className="flex w-full flex-1 flex-col items-center gap-3 p-6 text-center md:p-7">
        <h3 className="w-full font-display text-xl font-semibold leading-snug md:text-[1.35rem]">
          {title}
        </h3>
        {audience.trim() ? (
          <p className="w-full text-sm text-[var(--muted)] leading-relaxed md:text-base">{audience}</p>
        ) : null}
        {description.trim() ? (
          <p className="w-full text-sm text-[var(--muted)] leading-relaxed md:text-base">{description}</p>
        ) : null}
        <div className="flex w-full flex-wrap justify-center gap-2 pt-1">
          {meta?.map((item) => (
            <MetaPill key={item}>{item}</MetaPill>
          ))}
          <Link href="/compte/cartes" className="no-underline">
            <MetaPill>Cartes de crédits disponibles</MetaPill>
          </Link>
        </div>
        {button}
      </div>
    </article>
  );
}

export function excerptParagraphs(text: string, max = 3): string[] {
  return text
    .split(/(?<=\.)\s+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .slice(0, max);
}

export function splitBioParagraphs(text: string): string[] {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  if (paragraphs.length > 0) return paragraphs;
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}
