"use client";

import { usePathname } from "next/navigation";
import { Children, cloneElement, isValidElement, type CSSProperties, type ReactElement, type ReactNode, type RefObject } from "react";
import { revealStorageKey } from "@/lib/scroll-reveal-memory";
import { revealClass, useRevealMode } from "@/components/use-scroll-reveal";

type ScrollStaggerProps = {
  children: ReactNode;
  className?: string;
  staggerMs?: number;
  /** Identifiant stable du groupe, pour ne jouer l'animation qu'une fois par visite. */
  onceKey?: string;
  as?: "div" | "ul";
};

const STAGGER_OBSERVER = { threshold: 0.08, rootMargin: "0px 0px -6% 0px" };

export function ScrollStagger({
  children,
  className = "",
  staggerMs = 110,
  onceKey = "",
  as = "div",
}: ScrollStaggerProps) {
  const pathname = usePathname() ?? "";
  const storageKey = onceKey ? revealStorageKey(pathname, onceKey) : "";
  const { ref, mode } = useRevealMode(storageKey, STAGGER_OBSERVER);

  const items = Children.map(children, (child, index) => {
    if (!isValidElement(child)) return child;

    const element = child as ReactElement<{ className?: string; style?: CSSProperties }>;
    const existingClass = element.props.className ?? "";

    return cloneElement(element, {
      className: revealClass(mode, existingClass),
      style: {
        ...element.props.style,
        transitionDelay: mode === "shown" ? undefined : `${index * staggerMs}ms`,
      },
    });
  });

  if (as === "ul") {
    return (
      <ul
        ref={ref as RefObject<HTMLUListElement | null>}
        data-reveal={storageKey || undefined}
        className={className}
      >
        {items}
      </ul>
    );
  }

  return (
    <div ref={ref as RefObject<HTMLDivElement | null>} data-reveal={storageKey || undefined} className={className}>
      {items}
    </div>
  );
}
