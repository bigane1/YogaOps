import { createHmac, timingSafeEqual } from "node:crypto";

/** Secret partagé avec la session membre : le lien de désinscription n'est pas devinable. */
function authSecret(): string {
  return (
    process.env.NEXTAUTH_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.ADMIN_BACKOFFICE_PIN ||
    "dev-member-secret"
  );
}

export function memberAllowsPromotion(member: { marketingOptIn: boolean }): boolean {
  return member.marketingOptIn === true;
}

export function marketingUnsubscribeToken(memberId: string): string {
  return createHmac("sha256", authSecret()).update(`marketing:${memberId}`).digest("base64url");
}

export function isValidMarketingUnsubscribeToken(memberId: string, token: string): boolean {
  const expected = marketingUnsubscribeToken(memberId);
  try {
    const a = Buffer.from(token);
    const b = Buffer.from(expected);
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function marketingUnsubscribeUrl(memberId: string): string {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://yogaops.fr").replace(/\/$/, "");
  const token = marketingUnsubscribeToken(memberId);
  return `${base}/compte/desinscription?id=${encodeURIComponent(memberId)}&token=${encodeURIComponent(token)}`;
}
