"use client";

import type { ReactNode, RefObject } from "react";
import { revealClass, useRevealMode } from "@/components/use-scroll-reveal";

type ScrollRevealProps = {
  children: ReactNode;
  delay?: number;
  className?: string;
  /** Identifiant stable du bloc, pour ne jouer l'animation qu'une fois pendant la visite. */
  onceKey?: string;
};

const REVEAL_OBSERVER = { threshold: 0.08, rootMargin: "0px 0px -4% 0px" };

export function ScrollReveal({ children, delay = 0, className = "", onceKey = "" }: ScrollRevealProps) {
  const { ref, mode } = useRevealMode(onceKey, REVEAL_OBSERVER);

  return (
    <div
      ref={ref as RefObject<HTMLDivElement | null>}
      data-reveal={onceKey || undefined}
      className={revealClass(mode, className)}
      style={{ transitionDelay: mode === "wait" ? `${delay}ms` : undefined }}
    >
      {children}
    </div>
  );
}
