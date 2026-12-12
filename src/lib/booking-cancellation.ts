import type { TransactionClient as Tx } from "@/generated/prisma/internal/prismaNamespace";
import {
  BookingStatus,
  CreditEligibility,
  MemberCreditStatus,
  PaymentMethod,
} from "@/generated/prisma/enums";
import {
  addCalendarMonths,
  EXPIRED_CARD_CREDIT_VALIDITY_DAYS,
  isCancellationAllowed,
  UNIT_CREDIT_VALIDITY_MONTHS,
} from "@/lib/booking-policy";
import { addValidityDays, eligibilityForCourse, eligibilityLabel } from "@/lib/credits";
import {
  sendBookingCancellationEmails,
  type BookingCancellationMailInput,
  type CancellationCreditInfo,
} from "@/lib/mail";
import { prisma } from "@/lib/prisma";
import { startOfWeekMonday } from "@/lib/db";

export type CancelBookingResult =
  | { ok: false; reason: "not_found" | "past" | "too_late" }
  | {
      ok: true;
      /** Aucun mail n'est envoyé pour une réservation jamais confirmée (paiement en attente). */
      credit: CancellationCreditInfo | null;
      mail: BookingCancellationMailInput | null;
    };

/** Carte technique (jamais vendue) qui porte les crédits créés à l'annulation. */
async function getSystemPack(tx: Tx, eligibility: CreditEligibility, validityDays: number) {
  const existing = await tx.creditPack.findFirst({
    where: { isSystem: true, eligibility },
  });
  if (existing) return existing;
  return tx.creditPack.create({
    data: {
      name: `Crédit de séance annulée — ${eligibilityLabel(eligibility).toLowerCase()}`,
      description: "Crédit créé automatiquement lors de l'annulation d'une séance.",
      creditCount: 1,
      priceEur: 0,
      validityDays,
      eligibility,
      isActive: false,
      isSystem: true,
    },
  });
}

async function createCancellationCredit(
  tx: Tx,
  args: { memberId: string; eligibility: CreditEligibility; expiresAt: Date; now: Date },
) {
  const pack = await getSystemPack(tx, args.eligibility, 90);
  return tx.memberCreditCard.create({
    data: {
      memberId: args.memberId,
      packId: pack.id,
      remainingCredits: 1,
      totalCredits: 1,
      status: MemberCreditStatus.active,
      purchasedAt: args.now,
      expiresAt: args.expiresAt,
      source: "cancellation",
    },
  });
}

/**
 * Annule une réservation en appliquant la règle métier :
 * - cliente : seulement dans les délais (24 h collectif / 48 h individuel) ;
 * - admin : toujours possible (annulation par YogaOps).
 * Séance payée avec un crédit → crédit remis sur la carte (date d'origine).
 * Séance payée à l'unité → aucun remboursement, un crédit du même type est créé.
 */
export async function cancelBookingWithPolicy(args: {
  bookingId: string;
  actor: "client" | "admin";
  /** Obligatoire pour une annulation par la cliente (contrôle de propriété). */
  memberId?: string;
  now?: Date;
}): Promise<CancelBookingResult> {
  const now = args.now ?? new Date();

  const result = await prisma.$transaction(async (tx): Promise<CancelBookingResult> => {
    const booking = await tx.booking.findFirst({
      where: {
        id: args.bookingId,
        ...(args.actor === "client" ? { memberId: args.memberId ?? "__none__" } : {}),
        status: { in: [BookingStatus.pending, BookingStatus.confirmed] },
      },
      include: {
        slot: { include: { course: true } },
        memberCreditCard: { include: { pack: true } },
      },
    });
    if (!booking) return { ok: false, reason: "not_found" };

    const { slot } = booking;
    if (args.actor === "client") {
      if (slot.startsAt < now) return { ok: false, reason: "past" };
      if (!isCancellationAllowed(slot.startsAt, slot.course, now)) {
        return { ok: false, reason: "too_late" };
      }
    }

    let credit: CancellationCreditInfo | null = null;
    let outcome = "none";
    let compensationCardId: string | null = null;
    const wasConfirmed = booking.status === BookingStatus.confirmed;

    if (wasConfirmed && booking.memberId) {
      if (booking.paymentMethod === PaymentMethod.credit_pack) {
        const card = booking.memberCreditCard;
        const cardStillValid =
          !!card && !card.refundedAt && card.expiresAt.getTime() > now.getTime();

        if (card && cardStillValid) {
          const nextRemaining = Math.min(card.remainingCredits + 1, card.totalCredits);
          await tx.memberCreditCard.update({
            where: { id: card.id },
            data: { remainingCredits: nextRemaining, status: MemberCreditStatus.active },
          });
          credit = { kind: "recredited", expiresAt: card.expiresAt, viaNewCredit: false };
          outcome = "recredited";
        } else if (!card?.refundedAt) {
          // Carte expirée entre la réservation et l'annulation : crédit de remplacement.
          const eligibility = card?.pack.eligibility ?? eligibilityForCourse(slot.course);
          const expiresAt = addValidityDays(now, EXPIRED_CARD_CREDIT_VALIDITY_DAYS);
          const created = await createCancellationCredit(tx, {
            memberId: booking.memberId,
            eligibility,
            expiresAt,
            now,
          });
          compensationCardId = created.id;
          credit = { kind: "recredited", expiresAt, viaNewCredit: true };
          outcome = "recredited_new_credit";
        }
      } else if (booking.paymentMethod === PaymentMethod.stripe) {
        const eligibility = eligibilityForCourse(slot.course);
        const expiresAt = addCalendarMonths(now, UNIT_CREDIT_VALIDITY_MONTHS);
        const created = await createCancellationCredit(tx, {
          memberId: booking.memberId,
          eligibility,
          expiresAt,
          now,
        });
        compensationCardId = created.id;
        credit = {
          kind: "unit_credit",
          expiresAt,
          creditLabel: eligibilityLabel(eligibility).toLowerCase(),
        };
        outcome = "unit_credit";
      }
    }

    await tx.booking.update({
      where: { id: booking.id },
      data: {
        status: BookingStatus.cancelled,
        cancelledAt: now,
        cancelledBy: args.actor,
        cancellationOutcome: outcome,
        compensationCardId,
      },
    });
    await tx.timeSlot.update({
      where: { id: booking.slotId },
      data: {
        available: slot.available + 1,
        booked: Math.max(slot.booked - 1, 0),
      },
    });

    // Abonnement (ancien système) : la séance est rendue au quota de la semaine.
    if (
      args.actor === "admin" &&
      booking.paymentMethod === PaymentMethod.subscription &&
      booking.subscriptionId
    ) {
      const weekStart = startOfWeekMonday(slot.startsAt);
      const weekRecord = await tx.subscriptionWeek.findUnique({
        where: {
          subscriptionId_weekStart: { subscriptionId: booking.subscriptionId, weekStart },
        },
      });
      if (!weekRecord) {
        await tx.subscriptionWeek.create({
          data: { subscriptionId: booking.subscriptionId, weekStart, remainingSessions: 1 },
        });
      } else {
        await tx.subscriptionWeek.update({
          where: { id: weekRecord.id },
          data: { remainingSessions: weekRecord.remainingSessions + 1 },
        });
      }
    }

    // Seules les réservations confirmées ont donné lieu à un mail de confirmation.
    const mail: BookingCancellationMailInput | null = wasConfirmed
      ? {
          bookingId: booking.id,
          customerName: booking.customerName,
          customerEmail: booking.customerEmail,
          courseTitle: slot.course.title,
          startsAt: slot.startsAt,
          cancelledBy: args.actor,
          credit: credit ?? { kind: "none" },
        }
      : null;

    return { ok: true, credit, mail };
  });

  if (result.ok && result.mail) {
    await sendBookingCancellationEmails(result.mail);
  }
  return result;
}
