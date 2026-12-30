"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type MouseEvent } from "react";
import { useLenis } from "lenis/react";
import { BrandLogo } from "@/components/brand-logo";
import { useSiteNavLabels } from "@/components/site-nav-labels";

const HOME_PATH = "/accueil";
/** Posé au clic sur le logo depuis une autre page : l'accueil s'ouvre alors tout en haut. */
const SCROLL_TOP_FLAG = "yogaops-home-scroll-top";

type NavLink = {
  href: string;
  label: string;
  /** Dernier élément : séparé visuellement du reste du menu. */
  separated?: boolean;
};

export function SiteNav() {
  const labels = useSiteNavLabels();
  const links: NavLink[] = [
    { href: "/reserver-une-seance", label: labels.cours },
    { href: "/ateliers", label: labels.ateliers },
    { href: "/entreprise", label: labels.entreprise },
    { href: "/a-propos-de-moi", label: labels.apropos },
    { href: "/blog", label: labels.blog },
    { href: "/compte", label: labels.connexion, separated: true },
  ];
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const lenis = useLenis();

  // Arrivée sur l'accueil via le logo depuis une autre page : on force le haut de page.
  useEffect(() => {
    if (pathname !== HOME_PATH) return;
    let flagged = false;
    try {
      flagged = window.sessionStorage.getItem(SCROLL_TOP_FLAG) === "1";
    } catch {
      /* stockage indisponible : on ignore */
    }
    if (!flagged) return;
    try {
      window.sessionStorage.removeItem(SCROLL_TOP_FLAG);
    } catch {
      /* ignore */
    }
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    window.scrollTo(0, 0);
  }, [pathname, lenis]);

  const onLogoClick = (event: MouseEvent<HTMLAnchorElement>) => {
    setOpen(false);
    // Clic « spécial » (nouvel onglet, etc.) : on laisse le navigateur faire.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    if (pathname === HOME_PATH) {
      // Déjà sur l'accueil : remontée fluide en haut, sans recharger la page.
      event.preventDefault();
      if (window.location.hash) {
        window.history.replaceState(null, "", HOME_PATH);
      }
      if (lenis) {
        lenis.scrollTo(0, { force: true });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }
    try {
      window.sessionStorage.setItem(SCROLL_TOP_FLAG, "1");
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    const onResize = () => {
      if (window.matchMedia("(min-width: 1024px)").matches) setOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-[100] border-b border-[var(--border-soft)] bg-[var(--background)]/95 backdrop-blur-sm">
      <nav
        className="relative z-[101] mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-5 py-4 md:px-8"
        aria-label="Navigation principale"
      >
        <Link
          href={HOME_PATH}
          className="flex items-center gap-2 font-display text-lg font-medium tracking-tight text-[var(--foreground)] md:text-xl"
          onClick={onLogoClick}
        >
          <BrandLogo size={30} className="shrink-0" />
          {labels.brandName}
        </Link>

        <button
          type="button"
          className="flex shrink-0 items-center justify-center rounded-lg border border-[var(--border-soft)] bg-white px-3 py-2 text-sm font-medium lg:hidden"
          aria-expanded={open}
          aria-controls="site-nav-mobile-panel"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? labels.fermer : labels.menu}
        </button>

        <ul className="hidden items-center gap-0.5 text-sm lg:flex">
          {links.map((item) => (
            <li key={item.href} className={item.separated ? "lg:ml-6" : undefined}>
              <Link
                href={item.href}
                className="rounded-lg px-2.5 py-2 text-[var(--muted)] hover:bg-[var(--beige)] hover:text-[var(--foreground)]"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {open ? (
        <>
          <button
            type="button"
            className="fixed inset-0 z-[98] bg-black/20 lg:hidden"
            aria-label="Fermer le menu"
            onClick={() => setOpen(false)}
          />
          <div
            id="site-nav-mobile-panel"
            className="relative z-[99] border-t border-[var(--border-soft)] bg-white lg:hidden"
          >
            <ul className="flex flex-col py-2">
              {links.map((item) => (
                <li
                  key={item.href}
                  className={
                    item.separated ? "mt-2 border-t border-[var(--border-soft)] pt-2" : undefined
                  }
                >
                  <Link
                    href={item.href}
                    className="block px-6 py-3.5 text-base hover:bg-[var(--beige)]"
                    onClick={() => setOpen(false)}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </>
      ) : null}
    </header>
  );
}
