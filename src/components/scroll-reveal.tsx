"use client";

import { usePathname } from "next/navigation";
import type { ReactNode, RefObject } from "react";
import { revealStorageKey } from "@/lib/scroll-reveal-memory";
import { revealClass, useRevealMode } from "@/components/use-scroll-reveal";

type ScrollRevealProps = {
  children: ReactNode;
  delay?: number;
  className?: string;
  /** Identifiant stable du bloc, pour ne jouer l'animation qu'une fois par visite. */
  onceKey?: string;
};

const REVEAL_OBSERVER = { threshold: 0.12, rootMargin: "0px 0px -8% 0px" };

export function ScrollReveal({ children, delay = 0, className = "", onceKey = "" }: ScrollRevealProps) {
  const pathname = usePathname() ?? "";
  const storageKey = onceKey ? revealStorageKey(pathname, onceKey) : "";
  const { ref, mode } = useRevealMode(storageKey, REVEAL_OBSERVER);

  return (
    <div
      ref={ref as RefObject<HTMLDivElement | null>}
      data-reveal={storageKey || undefined}
      className={revealClass(mode, className)}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}
