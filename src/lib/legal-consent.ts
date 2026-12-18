import { createHash } from "node:crypto";
import { getLandingContent } from "@/lib/landing-content";
import { prisma } from "@/lib/prisma";

import {
  ACCOUNT_LEGAL_CHECKBOX_TEXT,
  CGV_CHECKBOX_TEXT,
  MARKETING_CHECKBOX_TEXT,
  MARKETING_OPT_OUT_TEXT,
  WITHDRAWAL_CHECKBOX_TEXT,
  WITHDRAWAL_RIGHT_DOCUMENT,
} from "@/lib/consent-texts";

export {
  ACCOUNT_LEGAL_CHECKBOX_TEXT,
  CGV_CHECKBOX_TEXT,
  MARKETING_CHECKBOX_TEXT,
  MARKETING_OPT_OUT_TEXT,
  WITHDRAWAL_CHECKBOX_TEXT,
};

export type ConsentKind = "cgv" | "withdrawal_waiver" | "privacy" | "withdrawal_right" | "marketing";
export type ConsentSubject = "booking" | "credit_pack" | "account";

type ConsentClient = Pick<typeof prisma, "consentRecord" | "legalDocumentVersion">;

/** Empreinte (12 caractères) du texte actuel des CGV. */
export function hashLegalText(content: string): string {
  return createHash("sha256").update(content.trim()).digest("hex").slice(0, 12);
}

export async function getCurrentCgvVersion(): Promise<{ version: string; content: string }> {
  const landing = await getLandingContent();
  return { version: hashLegalText(landing.cgvContent), content: landing.cgvContent };
}

export async function getCurrentPrivacyVersion(): Promise<{ version: string; content: string }> {
  const landing = await getLandingContent();
  return { version: hashLegalText(landing.privacyContent), content: landing.privacyContent };
}

/** Version du droit de rétractation présenté sur la page Tarifs. */
export function getCurrentWithdrawalRightVersion(): { version: string; content: string } {
  return {
    version: hashLegalText(WITHDRAWAL_RIGHT_DOCUMENT),
    content: WITHDRAWAL_RIGHT_DOCUMENT,
  };
}

/** Version du texte de la case « actualités ». */
export function getMarketingConsentVersion(optIn: boolean): { version: string; content: string } {
  const content = optIn ? MARKETING_CHECKBOX_TEXT : MARKETING_OPT_OUT_TEXT;
  return { version: hashLegalText(content), content };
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
    /** « cgv » pour les CGV, « privacy » pour la politique de confidentialité. */
    documentKind?: string;
    textShown?: string;
    /** false = refus ou retrait du consentement. */
    granted?: boolean;
  },
): Promise<void> {
  await client.legalDocumentVersion.upsert({
    where: { id: args.cgv.version },
    create: {
      id: args.cgv.version,
      kind: args.documentKind ?? "cgv",
      content: args.cgv.content,
    },
    update: {},
  });
  const shown =
    args.textShown ??
    (args.kind === "privacy" || args.kind === "withdrawal_right"
      ? ACCOUNT_LEGAL_CHECKBOX_TEXT
      : args.kind === "cgv"
        ? CGV_CHECKBOX_TEXT
        : args.kind === "marketing"
          ? MARKETING_CHECKBOX_TEXT
          : WITHDRAWAL_CHECKBOX_TEXT);
  await client.consentRecord.create({
    data: {
      memberId: args.memberId,
      memberEmail: args.memberEmail,
      kind: args.kind,
      subject: args.subject,
      subjectId: args.subjectId ?? null,
      cgvVersion: args.cgv.version,
      textShown: shown,
      granted: args.granted ?? true,
    },
  });
}
