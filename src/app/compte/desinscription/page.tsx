export const dynamic = "force-dynamic";

import { SiteNav } from "@/components/site-nav";
import { prisma } from "@/lib/prisma";
import { MARKETING_OPT_OUT_TEXT } from "@/lib/consent-texts";
import { getMarketingConsentVersion, recordConsent } from "@/lib/legal-consent";
import { isValidMarketingUnsubscribeToken } from "@/lib/marketing";

type Props = { searchParams: Promise<{ id?: string; token?: string }> };

export default async function DesinscriptionPage({ searchParams }: Props) {
  const params = await searchParams;
  const id = params.id?.trim() ?? "";
  const token = params.token?.trim() ?? "";
  const member =
    id && token && isValidMarketingUnsubscribeToken(id, token)
      ? await prisma.member.findUnique({ where: { id } })
      : null;

  if (member?.marketingOptIn) {
    await prisma.member.update({
      where: { id: member.id },
      data: { marketingOptIn: false },
    });
    const marketing = getMarketingConsentVersion(false);
    await recordConsent(prisma, {
      memberId: member.id,
      memberEmail: member.email,
      subject: "account",
      kind: "marketing",
      cgv: marketing,
      documentKind: "marketing",
      textShown: MARKETING_OPT_OUT_TEXT,
      granted: false,
    });
  }

  return (
    <div className="page-shell">
      <SiteNav />
      <main className="mx-auto w-full max-w-md px-5 py-10 md:px-8">
        <h1 className="font-display text-3xl font-medium tracking-tight">Actualités</h1>
        <p className="mt-4 text-sm leading-relaxed">
          {member
            ? "Vous ne recevrez plus les actualités de YogaOps par e-mail. Vous pouvez réactiver ce choix depuis Mon compte."
            : "Ce lien de désinscription n'est pas valable."}
        </p>
      </main>
    </div>
  );
}
