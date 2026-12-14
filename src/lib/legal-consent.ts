import { createHash } from "node:crypto";
import { getLandingContent } from "@/lib/landing-content";
import { prisma } from "@/lib/prisma";

import { CGV_CHECKBOX_TEXT, WITHDRAWAL_CHECKBOX_TEXT } from "@/lib/consent-texts";

export { CGV_CHECKBOX_TEXT, WITHDRAWAL_CHECKBOX_TEXT };

export type ConsentKind = "cgv" | "withdrawal_waiver";
export type ConsentSubject = "booking" | "credit_pack";

type ConsentClient = Pick<typeof prisma, "consentRecord" | "legalDocumentVersion">;

/** Empreinte (12 caractères) du texte actuel des CGV. */
export function hashLegalText(content: string): string {
  return createHash("sha256").update(content.trim()).digest("hex").slice(0, 12);
}

export async function getCurrentCgvVersion(): Promise<{ version: string; content: string }> {
  const landing = await getLandingContent();
  return { version: hashLegalText(landing.cgvContent), content: landing.cgvContent };
}

/** Une case HTML cochée envoie « 1 » (value) ; absente si non cochée. */
export function isChecked(value: FormDataEntryValue | null): boolean {
  return value === "1" || value === "on";
}

/**
 * Conserve la preuve d'acceptation : date/heure, version des CGV (empreinte + copie du texte),
 * cliente et libellé de la case cochée.
 */
export async function recordConsent(
  client: ConsentClient,
  args: {
    memberId: string;
    memberEmail: string;
    kind: ConsentKind;
    subject: ConsentSubject;
    subjectId?: string | null;
    cgv: { version: string; content: string };
  },
): Promise<void> {
  await client.legalDocumentVersion.upsert({
    where: { id: args.cgv.version },
    create: { id: args.cgv.version, kind: "cgv", content: args.cgv.content },
    update: {},
  });
  await client.consentRecord.create({
    data: {
      memberId: args.memberId,
      memberEmail: args.memberEmail,
      kind: args.kind,
      subject: args.subject,
      subjectId: args.subjectId ?? null,
      cgvVersion: args.cgv.version,
      textShown: args.kind === "cgv" ? CGV_CHECKBOX_TEXT : WITHDRAWAL_CHECKBOX_TEXT,
    },
  });
}
