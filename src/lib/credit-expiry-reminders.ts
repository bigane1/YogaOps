import { MemberCreditStatus } from "@/generated/prisma/enums";
import { EXPIRY_REMINDER_DAYS_BEFORE } from "@/lib/booking-policy";
import { sendCreditExpiryReminderEmail } from "@/lib/mail";
import { memberDisplayName } from "@/lib/member-auth";
import { prisma } from "@/lib/prisma";
import { fixGluedWords } from "@/lib/french-spelling";

/**
 * Envoie le rappel d'expiration (EXPIRY_REMINDER_DAYS_BEFORE jours avant) pour les cartes de
 * crédits encore utilisables : achetées, ou créées à l'annulation d'une séance payée à l'unité.
 * Idempotent : `expiryReminderSentAt` évite tout double envoi.
 */
export async function sendDueCreditExpiryReminders(now = new Date()) {
  const horizon = new Date(now.getTime() + EXPIRY_REMINDER_DAYS_BEFORE * 24 * 60 * 60 * 1000);

  const cards = await prisma.memberCreditCard.findMany({
    where: {
      status: MemberCreditStatus.active,
      remainingCredits: { gt: 0 },
      refundedAt: null,
      expiryReminderSentAt: null,
      expiresAt: { gt: now, lte: horizon },
    },
    include: { member: true, pack: true },
  });

  let sent = 0;
  for (const card of cards) {
    const ok = await sendCreditExpiryReminderEmail({
      customerName: memberDisplayName(card.member),
      customerEmail: card.member.email,
      cardName: fixGluedWords(card.pack.name),
      remainingCredits: card.remainingCredits,
      expiresAt: card.expiresAt,
    });
    if (ok) {
      await prisma.memberCreditCard.update({
        where: { id: card.id },
        data: { expiryReminderSentAt: new Date() },
      });
      sent += 1;
    }
  }
  return { checked: cards.length, sent };
}
