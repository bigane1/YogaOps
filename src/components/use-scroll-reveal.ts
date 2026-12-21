"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { rememberBlockRevealed, wasBlockRevealed } from "@/lib/scroll-reveal-memory";

export type RevealMode = "wait" | "animate" | "shown";

export function revealClass(mode: RevealMode, extra = "") {
  const visible = mode !== "wait";
  const instant = mode === "shown";
  return `scroll-reveal${visible ? " scroll-reveal--visible" : ""}${instant ? " scroll-reveal--instant" : ""} ${extra}`.trim();
}

/**
 * Même seuil que les blocs déjà en place sur l'accueil.
 * `shown` = déjà vu, mouvement réduit, ou filet de sécurité : pas de transition.
 * `animate` = première apparition à l'écran.
 */
export function useRevealMode(storageKey: string, observerOptions: IntersectionObserverInit) {
  const ref = useRef<HTMLElement | null>(null);
  const optionsRef = useRef(observerOptions);
  const [mode, setMode] = useState<RevealMode>("wait");

  useLayoutEffect(() => {
    document.documentElement.classList.add("reveal-ready");

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fallback = document.getElementById("reveal-fallback") !== null;
    if (reduced || fallback || (storageKey && wasBlockRevealed(storageKey))) {
      if (storageKey && !reduced) rememberBlockRevealed(storageKey);
      setMode("shown");
      return;
    }

    const el = ref.current;
    if (!el) return;

    let done = false;
    let observer: IntersectionObserver;
    const finish = (next: RevealMode) => {
      if (done) return;
      done = true;
      if (storageKey) rememberBlockRevealed(storageKey);
      setMode(next);
      observer.disconnect();
    };

    observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) finish("animate");
    }, optionsRef.current);

    observer.observe(el);

    const failsafe = window.setTimeout(() => {
      const node = ref.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const inView = rect.top < window.innerHeight && rect.bottom > 0;
      if (inView) finish("animate");
    }, 1500);

    return () => {
      done = true;
      observer.disconnect();
      window.clearTimeout(failsafe);
    };
  }, [storageKey]);

  return { ref, mode };
}
