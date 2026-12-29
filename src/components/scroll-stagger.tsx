"use client";

import { Children, cloneElement, isValidElement, type CSSProperties, type ReactElement, type ReactNode, type RefObject } from "react";
import { revealClass, useRevealMode } from "@/components/use-scroll-reveal";

type ScrollStaggerProps = {
  children: ReactNode;
  className?: string;
  staggerMs?: number;
  /** Identifiant stable du groupe, pour ne jouer l'animation qu'une fois pendant la visite. */
  onceKey?: string;
  as?: "div" | "ul";
};

const STAGGER_OBSERVER = { threshold: 0.05, rootMargin: "0px 0px -4% 0px" };

export function ScrollStagger({
  children,
  className = "",
  staggerMs = 100,
  onceKey = "",
  as = "div",
}: ScrollStaggerProps) {
  const { ref, mode } = useRevealMode(onceKey, STAGGER_OBSERVER);

  const items = Children.map(children, (child, index) => {
    if (!isValidElement(child)) return child;

    const element = child as ReactElement<{ className?: string; style?: CSSProperties }>;
    const existingClass = element.props.className ?? "";

    return cloneElement(element, {
      className: revealClass(mode, existingClass),
      style: {
        ...element.props.style,
        transitionDelay: mode === "animate" ? `${index * staggerMs}ms` : undefined,
      },
    });
  });

  if (as === "ul") {
    return (
      <ul
        ref={ref as RefObject<HTMLUListElement | null>}
        data-reveal={onceKey || undefined}
        className={className}
      >
        {items}
      </ul>
    );
  }

  return (
    <div ref={ref as RefObject<HTMLDivElement | null>} data-reveal={onceKey || undefined} className={className}>
      {items}
    </div>
  );
}
