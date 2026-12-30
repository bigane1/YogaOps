import { prisma } from "@/lib/prisma";
import { ensureLandingContentTable } from "@/lib/landing-content";
import {
  defaultSiteCopy,
  parseSiteCopy,
  type SiteCopy,
} from "@/lib/site-copy-defaults";

export type { SeoFields, SiteCopy } from "@/lib/site-copy-defaults";
export { defaultSiteCopy, fillTemplate, parseSiteCopy } from "@/lib/site-copy-defaults";

export async function getSiteCopy(): Promise<SiteCopy> {
  try {
    await ensureLandingContentTable();
    const rows = (await prisma.$queryRawUnsafe<Array<{ siteCopyJson: string | null }>>(
      "SELECT siteCopyJson FROM LandingContent WHERE id = 1 LIMIT 1",
    )) as Array<{ siteCopyJson: string | null }>;
    const raw = rows?.[0]?.siteCopyJson;
    if (!raw?.trim()) {
      try {
        await saveSiteCopy(defaultSiteCopy);
      } catch {
        // Le site public continue avec les textes publiés par défaut.
      }
      return defaultSiteCopy;
    }
    return parseSiteCopy(raw);
  } catch {
    return defaultSiteCopy;
  }
}

export async function saveSiteCopy(copy: SiteCopy): Promise<void> {
  await ensureLandingContentTable();
  await prisma.$executeRawUnsafe(
    "UPDATE LandingContent SET siteCopyJson = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = 1",
    JSON.stringify(copy),
  );
}
