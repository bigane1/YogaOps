import { MemberCreditStatus } from "@/generated/prisma/enums";
import { computePackExpiry, eligibilityLabel } from "@/lib/credits";
import { sendCreditPackPurchaseEmail } from "@/lib/mail";
import { getStripeReceiptUrl } from "@/lib/payments";
import { prisma } from "@/lib/prisma";
import { memberDisplayName } from "@/lib/member-auth";
import { fixGluedWords } from "@/lib/french-spelling";

type PaymentInfo = { amountEur: number | null; paymentIntentId: string | null };

/**
 * Crée la carte de crédits d'une cliente (paiement Stripe confirmé, ou bypass local),
 * puis envoie l'e-mail de confirmation + reçu. Idempotent sur `stripeSessionId`.
 * Volontairement hors d'un fichier « use server » : ne doit jamais être appelable depuis le navigateur.
 */
export async function activateCreditPackFromStripe(args: {
  packId: string;
  memberId: string;
  stripeSessionId: string;
  payment?: PaymentInfo;
}) {
  const existing = await prisma.memberCreditCard.findUnique({
    where: { stripeSessionId: args.stripeSessionId },
  });
  if (existing) return existing;

  const pack = await prisma.creditPack.findUnique({ where: { id: args.packId } });
  const member = await prisma.member.findUnique({ where: { id: args.memberId } });
  if (!pack || !member) return null;

  const now = new Date();
  let card;
  try {
    card = await prisma.memberCreditCard.create({
      data: {
        memberId: member.id,
        packId: pack.id,
        remainingCredits: pack.creditCount,
        totalCredits: pack.creditCount,
        status: MemberCreditStatus.active,
        purchasedAt: now,
        expiresAt: computePackExpiry(pack, now),
        stripeSessionId: args.stripeSessionId,
      },
    });
  } catch (error) {
    // Webhook et retour de paiement simultanés : l'autre appel a déjà créé la carte.
    const raced = await prisma.memberCreditCard.findUnique({
      where: { stripeSessionId: args.stripeSessionId },
    });
    if (raced) return raced;
    throw error;
  }

  const paidAmount = args.payment?.amountEur ?? null;
  const receiptUrl = args.payment
    ? await getStripeReceiptUrl(args.payment.paymentIntentId)
    : null;

  await sendCreditPackPurchaseEmail({
    customerName: memberDisplayName(member),
    customerEmail: member.email,
    packName: fixGluedWords(pack.name),
    creditCount: pack.creditCount,
    eligibilityLabel: eligibilityLabel(pack.eligibility),
    expiresAt: card.expiresAt,
    payment:
      paidAmount !== null
        ? {
            label: fixGluedWords(pack.name),
            amountEur: paidAmount,
            paidAt: now,
            reference: args.stripeSessionId,
            receiptUrl,
          }
        : undefined,
  });

  return card;
}
