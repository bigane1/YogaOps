"use client";

import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

export type RevealMode = "wait" | "animate" | "shown";

const revealedKeys = new Set<string>();

export function revealClass(mode: RevealMode, extra = "") {
  const visible = mode !== "wait";
  const instant = mode === "shown";
  return `scroll-reveal${visible ? " scroll-reveal--visible" : ""}${instant ? " scroll-reveal--instant" : ""} ${extra}`.trim();
}

function subscribeAlreadyShown() {
  return () => {};
}

function alreadyShown(storageKey: string) {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
  if (document.getElementById("reveal-fallback")) return true;
  return Boolean(storageKey && revealedKeys.has(storageKey));
}

/** Le bloc est à l'écran, ou déjà dépassé après un saut de défilement. */
function hasEntered(el: HTMLElement) {
  return el.getBoundingClientRect().top < window.innerHeight;
}

/**
 * `shown` = déjà vu, mouvement réduit, ou filet de sécurité : pas de transition.
 * `animate` = première apparition à l'écran.
 */
export function useRevealMode(storageKey: string, observerOptions: IntersectionObserverInit) {
  const ref = useRef<HTMLElement | null>(null);
  const optionsRef = useRef(observerOptions);
  const shown = useSyncExternalStore(
    subscribeAlreadyShown,
    () => alreadyShown(storageKey),
    () => false,
  );
  const [appeared, setAppeared] = useState(false);
  const [instant, setInstant] = useState(false);

  useLayoutEffect(() => {
    document.documentElement.classList.add("reveal-ready");

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (shown) {
      if (storageKey && !reduced) revealedKeys.add(storageKey);
      return;
    }

    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === "undefined") {
      if (storageKey) revealedKeys.add(storageKey);
      const frame = window.requestAnimationFrame(() => setAppeared(true));
      return () => window.cancelAnimationFrame(frame);
    }

    let done = false;
    const finish = (current?: IntersectionObserver) => {
      if (done) return;
      done = true;
      if (storageKey) revealedKeys.add(storageKey);
      setAppeared(true);
      current?.disconnect();
    };

    if (hasEntered(el)) {
      // Déjà à l'écran, ou déjà dépassé : visible tout de suite.
      if (storageKey) revealedKeys.add(storageKey);
      const frame = window.requestAnimationFrame(() => {
        setInstant(true);
        setAppeared(true);
      });
      return () => window.cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver((entries, current) => {
      if (entries[0]?.isIntersecting) finish(current);
    }, optionsRef.current);

    observer.observe(el);

    const onScroll = () => {
      const node = ref.current;
      if (node && hasEntered(node)) finish(observer);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const failsafe = window.setTimeout(() => {
      const node = ref.current;
      if (!node) return;
      if (hasEntered(node)) finish(observer);
    }, 1500);

    return () => {
      done = true;
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(failsafe);
    };
  }, [shown, storageKey]);

  // `appeared` gagne : mémoriser le bloc ne doit pas couper l'animation en cours.
  const mode: RevealMode = instant ? "shown" : appeared ? "animate" : shown ? "shown" : "wait";
  return { ref, mode };
}
