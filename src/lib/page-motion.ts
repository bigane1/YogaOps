export const LEGAL_PATHS = [
  "/mentions-legales",
  "/cgv",
  "/cgu",
  "/politique-de-confidentialite",
] as const;

export const AUTH_PATHS = ["/compte/connexion", "/compte/inscription"] as const;

export function isLegalPath(pathname: string) {
  return LEGAL_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export function isAuthPath(pathname: string) {
  return AUTH_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/** Transition de page : tout le site public, hors pages juridiques, connexion et inscription. */
export function shouldAnimatePageEnter(pathname: string) {
  if (!pathname || pathname.startsWith("/admin")) return false;
  if (isLegalPath(pathname) || isAuthPath(pathname)) return false;
  return true;
}
