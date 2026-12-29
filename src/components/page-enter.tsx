"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { shouldAnimatePageEnter } from "@/lib/page-motion";

const PAGE_ENTER_CLASS = "page-enter";
const PAGE_ENTER_MS = 450;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function scrollPageToTop() {
  if (window.location.hash) return;
  window.scrollTo(0, 0);
}

/**
 * Au changement de page, seul le contenu (`main`) remonte légèrement.
 * Le menu et le pied de page restent en place. Sans JavaScript, rien n'est masqué.
 */
export function PageEnter() {
  const pathname = usePathname() ?? "";
  const previousPath = useRef<string | null>(null);

  useEffect(() => {
    const previous = previousPath.current;
    previousPath.current = pathname;

    // Première ouverture : pas de transition, le contenu est déjà là.
    if (previous === null || previous === pathname) return;

    scrollPageToTop();
    window.requestAnimationFrame(scrollPageToTop);

    if (!shouldAnimatePageEnter(pathname) || prefersReducedMotion()) return;

    const main = document.querySelector("main");
    if (!(main instanceof HTMLElement)) return;

    main.classList.remove(PAGE_ENTER_CLASS);
    // Relance l'animation si l'on enchaîne deux navigations.
    void main.offsetWidth;
    main.classList.add(PAGE_ENTER_CLASS);

    const done = window.setTimeout(() => {
      main.classList.remove(PAGE_ENTER_CLASS);
    }, PAGE_ENTER_MS + 50);

    return () => {
      window.clearTimeout(done);
      main.classList.remove(PAGE_ENTER_CLASS);
    };
  }, [pathname]);

  return null;
}
