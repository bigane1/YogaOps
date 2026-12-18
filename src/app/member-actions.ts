"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { CreditEligibility, MemberCreditStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { getStripeClient } from "@/lib/stripe";
import { eligibilityLabel, packValidityLabel } from "@/lib/credits";
import { WITHDRAWAL_DAYS } from "@/lib/booking-policy";
import { cancelBookingWithPolicy } from "@/lib/booking-cancellation";
import { adminError, adminOk, type AdminResult } from "@/lib/admin-result";
import { fixGluedWords } from "@/lib/french-spelling";
import {
  ACCOUNT_LEGAL_CHECKBOX_TEXT,
  MARKETING_CHECKBOX_TEXT,
  getCurrentCgvVersion,
  getCurrentPrivacyVersion,
  getCurrentWithdrawalRightVersion,
  getMarketingConsentVersion,
  isChecked,
  recordConsent,
} from "@/lib/legal-consent";
import { isValidEmail, passwordIssue } from "@/lib/password-rules";
import { activateCreditPackFromStripe } from "@/lib/credit-purchase";
import { sendRefundEmail } from "@/lib/mail";
import { paymentIntentIdOf } from "@/lib/payments";
import {
  clearMemberSession,
  createMemberSession,
  getCurrentMember,
  hashPassword,
  isMemberProfileComplete,
  memberDisplayName,
  verifyPassword,
} from "@/lib/member-auth";

function toText(value: FormDataEntryValue | null): string {
  return String(value ?? "").trim();
}

function revalidateMemberPaths() {
  revalidatePath("/compte");
  revalidatePath("/compte/cartes");
  revalidatePath("/reserver-une-seance");
  revalidatePath("/tarifs");
  revalidatePath("/accueil");
  revalidatePath("/admin/cartes");
  revalidatePath("/admin/clients");
}

export async function registerMember(formData: FormData) {
  const email = toText(formData.get("email")).toLowerCase();
  const password = String(formData.get("password") ?? "");
  const passwordConfirm = String(formData.get("passwordConfirm") ?? "");
  const firstName = toText(formData.get("firstName"));
  const lastName = toText(formData.get("lastName"));
  const phone = toText(formData.get("phone"));
  const next = toText(formData.get("next")) || "/compte";
  const back = (error: string) =>
    redirect(`/compte/inscription?error=${error}&next=${encodeURIComponent(next)}`);

  if (!isValidEmail(email)) back("email");
  if (passwordIssue(password)) back("invalid");
  if (password !== passwordConfirm) back("mismatch");
  if (!firstName || !lastName) back("profile");
  if (!isChecked(formData.get("acceptLegal"))) back("consent");

  const existing = await prisma.member.findUnique({ where: { email } });
  if (existing) {
    redirect(`/compte/connexion?error=exists&next=${encodeURIComponent(next)}`);
  }

  const marketingOptIn = isChecked(formData.get("acceptMarketing"));
  const member = await prisma.member.create({
    data: {
      email,
      passwordHash: await hashPassword(password),
      firstName,
      lastName,
      phone,
      profileComplete: true,
      marketingOptIn,
    },
  });

  const [cgv, privacy] = await Promise.all([getCurrentCgvVersion(), getCurrentPrivacyVersion()]);
  const withdrawalRight = getCurrentWithdrawalRightVersion();
  const proof = {
    memberId: member.id,
    memberEmail: member.email,
    subject: "account" as const,
    textShown: ACCOUNT_LEGAL_CHECKBOX_TEXT,
  };
  await recordConsent(prisma, { ...proof, kind: "cgv", cgv, documentKind: "cgv" });
  await recordConsent(prisma, {
    ...proof,
    kind: "privacy",
    cgv: privacy,
    documentKind: "privacy",
  });
  await recordConsent(prisma, {
    ...proof,
    kind: "withdrawal_right",
    cgv: withdrawalRight,
    documentKind: "withdrawal_right",
  });
  const marketing = getMarketingConsentVersion(true);
  await recordConsent(prisma, {
    memberId: member.id,
    memberEmail: member.email,
    subject: "account",
    kind: "marketing",
    cgv: marketing,
    documentKind: "marketing",
    textShown: MARKETING_CHECKBOX_TEXT,
    granted: marketingOptIn,
  });

  await createMemberSession(member.id);
  revalidateMemberPaths();
  redirect(next);
}

export async function loginMember(formData: FormData) {
  const email = toText(formData.get("email")).toLowerCase();
  const password = toText(formData.get("password"));
  const next = toText(formData.get("next")) || "/compte";

  const member = await prisma.member.findUnique({ where: { email } });
  if (!member?.passwordHash || !(await verifyPassword(password, member.passwordHash))) {
    redirect(`/compte/connexion?error=credentials&next=${encodeURIComponent(next)}`);
  }

  await createMemberSession(member.id);
  revalidateMemberPaths();

  if (!isMemberProfileComplete(member) || !member.profileComplete) {
    redirect(`/compte/profil?next=${encodeURIComponent(next)}`);
  }
  redirect(next);
}

export async function logoutMember() {
  await clearMemberSession();
  revalidateMemberPaths();
  redirect("/accueil");
}

/**
 * Annulation par la cliente, dans les délais (24 h collectif / 48 h individuel).
 * Séance payée avec un crédit → crédit recrédité sur la carte ; séance payée à l'unité →
 * aucun remboursement Stripe, un crédit du même type est créé (voir booking-policy.ts).
 */
export async function cancelMemberBooking(formData: FormData) {
  const member = await getCurrentMember();
  if (!member) redirect("/compte/connexion?next=/compte");

  const bookingId = toText(formData.get("bookingId"));
  if (!bookingId) redirect("/compte");

  const result = await cancelBookingWithPolicy({
    bookingId,
    actor: "client",
    memberId: member.id,
  });

  revalidateMemberPaths();
  if (!result.ok) {
    redirect(`/compte?cancel_error=${result.reason}`);
  }
  const outcome = result.credit?.kind ?? "none";
  redirect(`/compte?cancelled=${outcome}`);
}

export async function completeMemberProfile(formData: FormData) {
  const member = await getCurrentMember();
  if (!member) redirect("/compte/connexion");

  const firstName = toText(formData.get("firstName"));
  const lastName = toText(formData.get("lastName"));
  const phone = toText(formData.get("phone"));
  const next = toText(formData.get("next")) || "/compte";

  if (!firstName || !lastName) {
    redirect(`/compte/profil?error=profile&next=${encodeURIComponent(next)}`);
  }

  await prisma.member.update({
    where: { id: member.id },
    data: { firstName, lastName, phone, profileComplete: true },
  });

  revalidateMemberPaths();
  redirect(next);
}

/** Active ou retire les actualités par e-mail, et conserve la preuve. */
export async function updateMarketingConsent(formData: FormData) {
  const member = await getCurrentMember();
  if (!member) redirect("/compte/connexion?next=/compte/profil");

  const marketingOptIn = isChecked(formData.get("acceptMarketing"));
  await prisma.member.update({
    where: { id: member.id },
    data: { marketingOptIn },
  });
  const marketing = getMarketingConsentVersion(true);
  await recordConsent(prisma, {
    memberId: member.id,
    memberEmail: member.email,
    subject: "account",
    kind: "marketing",
    cgv: marketing,
    documentKind: "marketing",
    textShown: MARKETING_CHECKBOX_TEXT,
    granted: marketingOptIn,
  });

  revalidatePath("/compte/profil");
  redirect("/compte/profil?marketing=ok");
}

async function requireAdminPin(): Promise<boolean> {
  const { cookies } = await import("next/headers");
  return (await cookies()).get("yogaops_admin")?.value === "1";
}

function parseEligibility(value: FormDataEntryValue | null): CreditEligibility {
  const raw = toText(value);
  if (raw === "individuel") return CreditEligibility.individuel;
  if (raw === "collectif") return CreditEligibility.collectif;
  if (raw === "decouverte") return CreditEligibility.decouverte;
  return CreditEligibility.both;
}

function parseValidityMonths(value: FormDataEntryValue | null): number {
  return Math.max(0, Math.floor(Number(value ?? 0)) || 0);
}

export async function createCreditPack(formData: FormData): Promise<AdminResult> {
  if (!(await requireAdminPin())) return adminError("Session expirée. Reconnectez-vous au backoffice.");

  const eligibility = parseEligibility(formData.get("eligibility"));
  const name = fixGluedWords(toText(formData.get("name")));
  if (!name) return adminError("Le nom de la carte est obligatoire.");

  try {
    await prisma.creditPack.create({
      data: {
        name,
        description: fixGluedWords(toText(formData.get("description"))),
        creditCount: Math.max(1, Number(formData.get("creditCount") ?? 5)),
        priceEur: Math.max(1, Number(formData.get("priceEur") ?? 50)),
        validityDays: Math.max(1, Number(formData.get("validityDays") ?? 365)),
        validityMonths: parseValidityMonths(formData.get("validityMonths")),
        eligibility,
        isActive: true,
      },
    });
  } catch (error) {
    console.error("[createCreditPack]", error);
    return adminError("La carte n'a pas pu être créée. Vérifiez les valeurs et réessayez.");
  }

  revalidateMemberPaths();
  return adminOk("Carte créée.");
}

export async function updateCreditPack(formData: FormData): Promise<AdminResult> {
  if (!(await requireAdminPin())) return adminError("Session expirée. Reconnectez-vous au backoffice.");
  const id = toText(formData.get("id"));
  if (!id) return adminError("Carte introuvable.");

  const eligibility = parseEligibility(formData.get("eligibility"));
  const name = fixGluedWords(toText(formData.get("name")));
  if (!name) return adminError("Le nom de la carte est obligatoire.");

  try {
    await prisma.creditPack.update({
      where: { id },
      data: {
        name,
        description: fixGluedWords(toText(formData.get("description"))),
        creditCount: Math.max(1, Number(formData.get("creditCount") ?? 1)),
        priceEur: Math.max(1, Number(formData.get("priceEur") ?? 1)),
        validityDays: Math.max(1, Number(formData.get("validityDays") ?? 365)),
        validityMonths: parseValidityMonths(formData.get("validityMonths")),
        eligibility,
        isActive: formData.getAll("isActive").includes("1"),
      },
    });
  } catch (error) {
    console.error("[updateCreditPack]", error);
    return adminError("La modification n'a pas pu être enregistrée. Réessayez.");
  }

  revalidateMemberPaths();
  return adminOk("Modification enregistrée.");
}

export async function deleteCreditPack(formData: FormData): Promise<AdminResult> {
  if (!(await requireAdminPin())) return adminError("Session expirée. Reconnectez-vous au backoffice.");
  const id = toText(formData.get("id"));
  if (!id) return adminError("Carte introuvable.");

  try {
    // Une carte déjà achetée par une cliente ne peut pas disparaître : on garde l'historique
    // et on propose de la désactiver (elle n'est alors plus vendue).
    const purchasedCount = await prisma.memberCreditCard.count({ where: { packId: id } });
    if (purchasedCount > 0) {
      return adminError(
        `Suppression impossible : cette carte a déjà été achetée (${purchasedCount} fois). Décochez « Active » puis enregistrez pour ne plus la proposer à la vente. S'il s'agit d'une carte de test, utilisez ensuite « Supprimer définitivement avec les achats de test ».`,
      );
    }
    await prisma.creditPack.deleteMany({ where: { id } });
  } catch (error) {
    console.error("[deleteCreditPack]", error);
    return adminError("La carte n'a pas pu être supprimée. Réessayez.");
  }

  revalidateMemberPaths();
  return adminOk("Carte supprimée.");
}
/**
 * Suppression définitive d'une carte INACTIVE déjà achetée (cas des cartes de test) :
 * la carte, ses achats, les crédits associés et les preuves de consentement de ces achats.
 * Rien d'autre n'est touché : les comptes, les autres cartes et les réservations restent intacts
 * (une réservation payée avec un de ces crédits est conservée, simplement détachée de la carte).
 */
export async function purgeCreditPack(formData: FormData): Promise<AdminResult> {
  if (!(await requireAdminPin())) return adminError("Session expirée. Reconnectez-vous au backoffice.");
  const id = toText(formData.get("id"));
  if (!id) return adminError("Carte introuvable.");

  try {
    const pack = await prisma.creditPack.findUnique({ where: { id } });
    if (!pack || pack.isSystem) return adminError("Carte introuvable.");
    if (pack.isActive) {
      return adminError("Désactivez d'abord la carte (décochez « Active » puis enregistrez), puis supprimez-la.");
    }

    const result = await prisma.$transaction(async (tx) => {
      const cards = await tx.memberCreditCard.findMany({
        where: { packId: id },
        select: { id: true },
      });
      const cardIds = cards.map((card) => card.id);

      let detachedBookings = 0;
      if (cardIds.length > 0) {
        // Réservations payées avec ces crédits : conservées, détachées de la carte supprimée.
        const detached = await tx.booking.updateMany({
          where: { memberCreditCardId: { in: cardIds } },
          data: { memberCreditCardId: null },
        });
        detachedBookings = detached.count;
        await tx.booking.updateMany({
          where: { compensationCardId: { in: cardIds } },
          data: { compensationCardId: null },
        });
        await tx.memberCreditCard.deleteMany({ where: { id: { in: cardIds }, packId: id } });
      }
      // Preuves de consentement liées uniquement à l'achat de CETTE carte.
      await tx.consentRecord.deleteMany({ where: { subject: "credit_pack", subjectId: id } });
      await tx.creditPack.delete({ where: { id } });
      return { purchases: cardIds.length, detachedBookings };
    });

    revalidateMemberPaths();
    return adminOk(
      `Carte supprimée définitivement (${result.purchases} achat${result.purchases > 1 ? "s" : ""} supprimé${result.purchases > 1 ? "s" : ""}` +
        (result.detachedBookings > 0
          ? `, ${result.detachedBookings} réservation${result.detachedBookings > 1 ? "s" : ""} conservée${result.detachedBookings > 1 ? "s" : ""}`
          : "") +
        ").",
    );
  } catch (error) {
    console.error("[purgeCreditPack]", error);
    return adminError("La carte n'a pas pu être supprimée. Rien n'a été modifié.");
  }
}
/** Vérifie les cases à cocher d'un achat de carte et conserve la preuve d'acceptation. */
async function requirePackConsents(
  formData: FormData,
  member: { id: string; email: string },
  packId: string,
) {
  if (!isChecked(formData.get("acceptCgv")) || !isChecked(formData.get("acceptWithdrawalWaiver"))) {
    redirect("/compte/cartes?error=consent");
  }
  const cgv = await getCurrentCgvVersion();
  const base = {
    memberId: member.id,
    memberEmail: member.email,
    subject: "credit_pack" as const,
    subjectId: packId,
    cgv,
  };
  await recordConsent(prisma, { ...base, kind: "cgv" });
  await recordConsent(prisma, { ...base, kind: "withdrawal_waiver" });
}

export async function buyCreditPack(formData: FormData) {
  const member = await getCurrentMember();
  if (!member) {
    redirect("/compte/connexion?next=/compte/cartes");
  }
  if (!isMemberProfileComplete(member) || !member.profileComplete) {
    redirect("/compte/profil?next=/compte/cartes");
  }

  const packId = toText(formData.get("packId"));
  const pack = await prisma.creditPack.findFirst({
    where: { id: packId, isActive: true, isSystem: false },
  });
  if (!pack) redirect("/compte/cartes?error=pack");

  await requirePackConsents(formData, member, pack.id);

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  try {
    const session = await getStripeClient().checkout.sessions.create({
      mode: "payment",
      customer_email: member.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: pack.priceEur * 100,
            product_data: {
              name: fixGluedWords(pack.name),
              description: fixGluedWords(`${pack.creditCount} crédit${pack.creditCount > 1 ? "s" : ""} — valable ${packValidityLabel(pack)} à partir de l'achat`),
            },
          },
        },
      ],
      // Reçu envoyé par Stripe à la cliente (en plus de notre e-mail de confirmation).
      payment_intent_data: { receipt_email: member.email },
      metadata: {
        type: "credit_pack",
        packId: pack.id,
        memberId: member.id,
      },
      success_url: `${baseUrl}/compte/cartes?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/compte/cartes?cancelled=1`,
    });

    if (!session.url) redirect("/compte/cartes?error=stripe");
    redirect(session.url);
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "digest" in error &&
      String((error as { digest?: string }).digest).startsWith("NEXT_REDIRECT")
    ) {
      throw error;
    }
    console.error("[buyCreditPack]", error);
    const message = error instanceof Error ? error.message : "";
    if (/sk_test_|LIVE|STRIPE_SECRET|placeholder|manquante/i.test(message)) {
      redirect("/compte/cartes?error=stripe_config");
    }
    redirect("/compte/cartes?error=stripe");
  }
}

/** Bypass local : attribue une carte sans Stripe (localhost uniquement). */
export async function grantCreditPackLocalDev(formData: FormData) {
  const { isLocalDevEnvironment } = await import("@/lib/stripe");
  if (!isLocalDevEnvironment()) {
    redirect("/compte/cartes?error=stripe");
  }

  const member = await getCurrentMember();
  if (!member) {
    redirect("/compte/connexion?next=/compte/cartes");
  }
  if (!isMemberProfileComplete(member) || !member.profileComplete) {
    redirect("/compte/profil?next=/compte/cartes");
  }

  const packId = toText(formData.get("packId"));
  const pack = await prisma.creditPack.findFirst({
    where: { id: packId, isActive: true, isSystem: false },
  });
  if (!pack) redirect("/compte/cartes?error=pack");

  await requirePackConsents(formData, member, pack.id);

  const now = new Date();
  await activateCreditPackFromStripe({
    packId: pack.id,
    memberId: member.id,
    stripeSessionId: `local_dev_${member.id}_${pack.id}_${now.getTime()}`,
  });

  revalidateMemberPaths();
  redirect("/compte/cartes?success=1");
}

/** Montant du remboursement d'une carte, en euros (arrondi au centime). */
function roundCents(amount: number): number {
  return Math.round(amount * 100) / 100;
}

/**
 * Remboursement Stripe d'un achat de carte (admin), intégral et sans retenue de frais.
 * - « withdrawal » : rétractation dans les 14 jours = prix de la carte moins les crédits déjà
 *   utilisés, au prorata (prix ÷ nombre de crédits × crédits utilisés) ;
 * - « full » : erreur de paiement ou paiement en double = remboursement total.
 */
export async function refundCreditCardPurchase(formData: FormData) {
  if (!(await requireAdminPin())) return;
  const cardId = toText(formData.get("cardId"));
  const mode = toText(formData.get("mode")) === "full" ? "full" : "withdrawal";
  if (!cardId) return;

  const done = (code: string): never => {
    revalidateMemberPaths();
    redirect(`/admin/clients?refund=${code}`);
  };

  const card = await prisma.memberCreditCard.findUnique({
    where: { id: cardId },
    include: { pack: true, member: true },
  });
  if (!card) return done("not_found");
  if (card.refundedAt) return done("already_refunded");
  if (!card.stripeSessionId || card.stripeSessionId.startsWith("local_dev_")) {
    return done("no_payment");
  }

  const price = card.pack.priceEur;
  const used = Math.max(card.totalCredits - card.remainingCredits, 0);
  let amount = price;

  if (mode === "withdrawal") {
    const limit = new Date(card.purchasedAt);
    limit.setDate(limit.getDate() + WITHDRAWAL_DAYS);
    if (new Date() > limit) return done("withdrawal_expired");
    amount = roundCents(price - (price / card.totalCredits) * used);
  }
  if (amount <= 0) return done("nothing_to_refund");

  try {
    const stripe = getStripeClient();
    const session = await stripe.checkout.sessions.retrieve(card.stripeSessionId);
    const paymentIntent = paymentIntentIdOf(session);
    if (!paymentIntent) return done("no_payment");

    await stripe.refunds.create({
      payment_intent: paymentIntent,
      amount: Math.round(amount * 100),
      metadata: { cardId: card.id, mode },
    });
  } catch (error) {
    if (isRedirectErrorLike(error)) throw error;
    console.error("[refundCreditCardPurchase]", error);
    return done("stripe_error");
  }

  await prisma.memberCreditCard.update({
    where: { id: card.id },
    data: {
      remainingCredits: 0,
      status: MemberCreditStatus.expired,
      refundedAt: new Date(),
      refundedAmountEur: amount,
    },
  });

  await sendRefundEmail({
    customerName: memberDisplayName(card.member),
    customerEmail: card.member.email,
    label: `${fixGluedWords(card.pack.name)} (${eligibilityLabel(card.pack.eligibility).toLowerCase()})`,
    amountEur: amount,
    reason:
      mode === "withdrawal"
        ? used > 0
          ? `Rétractation dans les ${WITHDRAWAL_DAYS} jours : le prix de la carte est remboursé, moins les ${used} crédit${used > 1 ? "s" : ""} déjà utilisé${used > 1 ? "s" : ""} (au prorata).`
          : `Rétractation dans les ${WITHDRAWAL_DAYS} jours : la carte est remboursée en totalité.`
        : "Remboursement intégral (erreur de paiement ou paiement en double).",
  });

  return done(mode === "withdrawal" ? "withdrawal_ok" : "full_ok");
}

function isRedirectErrorLike(error: unknown): boolean {
  return (
    !!error &&
    typeof error === "object" &&
    "digest" in error &&
    String((error as { digest?: string }).digest).startsWith("NEXT_REDIRECT")
  );
}
