"use client";

import { createContext, useContext, type ReactNode } from "react";
import { defaultSiteCopy, type SiteCopy } from "@/lib/site-copy-defaults";

const SiteNavLabelsContext = createContext(defaultSiteCopy.nav);

export function SiteNavLabelsProvider({
  labels,
  children,
}: {
  labels: SiteCopy["nav"];
  children: ReactNode;
}) {
  return <SiteNavLabelsContext.Provider value={labels}>{children}</SiteNavLabelsContext.Provider>;
}

export function useSiteNavLabels() {
  return useContext(SiteNavLabelsContext);
}
