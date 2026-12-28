"use client";

import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { rememberBlockRevealed, wasBlockRevealed } from "@/lib/scroll-reveal-memory";

export type RevealMode = "wait" | "animate" | "shown";

export function revealClass(mode: RevealMode, extra = "") {
  const visible = mode !== "wait";
  const instant = mode === "shown";
  return `scroll-reveal${visible ? " scroll-reveal--visible" : ""}${instant ? " scroll-reveal--instant" : ""} ${extra}`.trim();
}

function subscribeAlreadyShown() {
  return () => {};
}

function alreadyShown(storageKey: string) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
  if (document.getElementById("reveal-fallback")) return true;
  return Boolean(storageKey && wasBlockRevealed(storageKey));
}

/**
 * Même seuil que les blocs déjà en place sur l'accueil.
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

  useLayoutEffect(() => {
    document.documentElement.classList.add("reveal-ready");

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (shown) {
      if (storageKey && !reduced) rememberBlockRevealed(storageKey);
      return;
    }

    const el = ref.current;
    if (!el) return;

    let done = false;
    const finish = (current: IntersectionObserver) => {
      if (done) return;
      done = true;
      if (storageKey) rememberBlockRevealed(storageKey);
      setAppeared(true);
      current.disconnect();
    };

    const observer = new IntersectionObserver((entries, current) => {
      if (entries[0]?.isIntersecting) finish(current);
    }, optionsRef.current);

    observer.observe(el);

    const failsafe = window.setTimeout(() => {
      const node = ref.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const inView = rect.top < window.innerHeight && rect.bottom > 0;
      if (inView) finish(observer);
    }, 1500);

    return () => {
      done = true;
      observer.disconnect();
      window.clearTimeout(failsafe);
    };
  }, [shown, storageKey]);

  const mode: RevealMode = shown ? "shown" : appeared ? "animate" : "wait";
  return { ref, mode };
}
