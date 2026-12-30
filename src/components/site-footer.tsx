import Link from "next/link";
import { stripContactLabel } from "@/lib/contact-links";
import { getLandingContent } from "@/lib/landing-content";
import { getSiteCopy } from "@/lib/site-copy";

export async function SiteFooter() {
  const [landing, copy] = await Promise.all([getLandingContent(), getSiteCopy()]);

  return (
    <footer className="mt-auto border-t border-[var(--border-soft)] bg-[var(--beige)]">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-5 py-10 text-sm md:px-8">
        <div className="grid grid-cols-1 gap-8 text-left md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
          <div className="space-y-1 md:col-start-1 md:row-start-1">
            <p className="font-display text-base font-medium">{copy.nav.brandName}</p>
            <p className="text-[var(--muted)]">{stripContactLabel(landing.footerAddress)}</p>
            <p className="text-[var(--muted)]">{stripContactLabel(landing.footerPhone)}</p>
            <p className="text-[var(--muted)]">{stripContactLabel(landing.footerEmail)}</p>
          </div>
          <div className="flex flex-col gap-1 md:col-start-2 md:row-start-1">
            <Link href="/compte" className="text-[var(--muted)] hover:text-[var(--foreground)]">
              {copy.footer.compte}
            </Link>
            <Link href="/reserver-une-seance" className="text-[var(--muted)] hover:text-[var(--foreground)]">
              {copy.footer.cours}
            </Link>
            <Link href="/compte/cartes" className="text-[var(--muted)] hover:text-[var(--foreground)]">
              {copy.footer.cartes}
            </Link>
            <Link href="/tarifs" className="text-[var(--muted)] hover:text-[var(--foreground)]">
              {copy.footer.tarifs}
            </Link>
          </div>
          <div className="flex flex-col gap-1 md:col-start-3 md:row-start-1">
            <Link href="/a-propos-de-moi" className="text-[var(--muted)] hover:text-[var(--foreground)]">
              {copy.footer.apropos}
            </Link>
            <Link href="/blog" className="text-[var(--muted)] hover:text-[var(--foreground)]">
              {copy.footer.blog}
            </Link>
            <Link href="/contact" className="text-[var(--muted)] hover:text-[var(--foreground)]">
              {copy.footer.contact}
            </Link>
          </div>
        </div>
        <div className="flex items-center justify-center gap-3 border-t border-[var(--border-soft)] pt-6">
          <a
            href={landing.instagramUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="brand-btn-secondary inline-flex h-9 w-9 items-center justify-center rounded-full"
            aria-label={copy.pages.socialInstagram}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
              <path
                fill="currentColor"
                d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2m0 1.8A3.95 3.95 0 0 0 3.8 7.75v8.5a3.95 3.95 0 0 0 3.95 3.95h8.5a3.95 3.95 0 0 0 3.95-3.95v-8.5a3.95 3.95 0 0 0-3.95-3.95h-8.5M17.5 6.4a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10m0 1.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4"
              />
            </svg>
          </a>
          <a
            href={landing.facebookUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="brand-btn-secondary inline-flex h-9 w-9 items-center justify-center rounded-full"
            aria-label={copy.pages.socialFacebook}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
              <path
                fill="currentColor"
                d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.88 3.77-3.88 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.25 0-1.64.78-1.64 1.57V12h2.79l-.45 2.89h-2.34v6.99A10 10 0 0 0 22 12"
              />
            </svg>
          </a>
          <a
            href={landing.linkedinUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="brand-btn-secondary inline-flex h-9 w-9 items-center justify-center rounded-full"
            aria-label={copy.pages.socialLinkedin}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
              <path
                fill="currentColor"
                d="M6.9 8.1a2 2 0 1 1 0-4 2 2 0 0 1 0 4ZM5 9.5h3.8V20H5V9.5Zm6.1 0h3.7V11h.1c.5-.9 1.7-1.8 3.4-1.8 3.7 0 4.4 2.2 4.4 5.2V20H19v-4.9c0-1.2 0-2.7-1.8-2.7s-2 1.4-2 2.6V20h-4.1V9.5Z"
              />
            </svg>
          </a>
        </div>
        <nav
          aria-label="Informations légales"
          className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 border-t border-[var(--border-soft)] pt-6 text-xs text-[var(--muted)]"
        >
          <Link href="/mentions-legales" className="underline underline-offset-2 hover:text-[var(--foreground)]">
            {copy.footer.mentions}
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="/cgv" className="underline underline-offset-2 hover:text-[var(--foreground)]">
            {copy.footer.cgv}
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="/cgu" className="underline underline-offset-2 hover:text-[var(--foreground)]">
            {copy.footer.cgu}
          </Link>
          <span aria-hidden="true">·</span>
          <Link
            href="/politique-de-confidentialite"
            className="underline underline-offset-2 hover:text-[var(--foreground)]"
          >
            {copy.footer.privacy}
          </Link>
        </nav>      </div>
    </footer>
  );
}
