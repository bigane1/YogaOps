import type Stripe from "stripe";
import { BookingStatus } from "@/generated/prisma/enums";
import { resolveOrCreateSharedZoomLink } from "@/lib/booking-zoom";
import { sendBookingConfirmationEmail } from "@/lib/mail";
import { prisma } from "@/lib/prisma";
import { getStripeClient } from "@/lib/stripe";

export function paymentIntentIdOf(session: Stripe.Checkout.Session): string | null {
  const pi = session.payment_intent;
  if (!pi) return null;
  return typeof pi === "string" ? pi : pi.id;
}

/** Lien du reçu hébergé par Stripe (envoyé dans nos e-mails de reçu). Jamais bloquant. */
export async function getStripeReceiptUrl(paymentIntentId: string | null): Promise<string | null> {
  if (!paymentIntentId) return null;
  try {
    const intent = await getStripeClient().paymentIntents.retrieve(paymentIntentId, {
      expand: ["latest_charge"],
    });
    const charge = intent.latest_charge;
    if (charge && typeof charge !== "string") return charge.receipt_url ?? null;
  } catch {
    // reçu Stripe optionnel : notre propre reçu est envoyé de toute façon
  }
  return null;
}

/**
 * Confirme une séance payée à l'unité (retour Stripe ou webhook).
 * Idempotent : seul le premier appel confirme et envoie le mail de confirmation + reçu.
 */
export async function finalizePaidBooking(
  session: Stripe.Checkout.Session,
): Promise<{ found: boolean; justConfirmed: boolean }> {
  const bookingId = session.metadata?.bookingId;
  if (!bookingId) return { found: false, justConfirmed: false };

  const paymentIntentId = paymentIntentIdOf(session);
  const amountPaidEur = typeof session.amount_total === "number" ? session.amount_total / 100 : null;

  let justConfirmed = false;
  let found = true;

  await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: { slot: { include: { course: true } } },
    });
    if (!booking) {
      found = false;
      return;
    }

    const paymentData = {
      stripeSessionId: session.id,
      stripePaymentIntentId: paymentIntentId ?? booking.stripePaymentIntentId,
      amountPaidEur: amountPaidEur ?? booking.amountPaidEur,
    };

    if (booking.status === BookingStatus.confirmed) {
      // Déjà confirmée : on complète seulement les informations de paiement manquantes.
      if (!booking.stripePaymentIntentId || booking.amountPaidEur == null) {
        await tx.booking.update({ where: { id: bookingId }, data: paymentData });
      }
      return;
    }

    // Paiement reçu après annulation de la réservation : on ne la ressuscite pas ici.
    if (booking.status === BookingStatus.cancelled) {
      await tx.booking.update({ where: { id: bookingId }, data: paymentData });
      return;
    }

    const zoomLink = await resolveOrCreateSharedZoomLink(tx, {
      bookingId,
      slotId: booking.slotId,
      courseTitle: booking.slot.course.title,
      slotStartsAt: booking.slot.startsAt,
      durationMin: booking.slot.course.durationMin,
      location: booking.slot.course.location,
      bookingZoomLink: booking.zoomLink,
    });

    await tx.booking.update({
      where: { id: bookingId },
      data: {
        status: BookingStatus.confirmed,
        zoomLink: zoomLink ?? undefined,
        ...paymentData,
      },
    });
    justConfirmed = true;
  });

  if (!found || !justConfirmed) return { found, justConfirmed };

  const updated = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { slot: { include: { course: true } } },
  });
  if (updated) {
    try {
      const receiptUrl = await getStripeReceiptUrl(paymentIntentId);
      const amount = updated.amountPaidEur ?? updated.slot.course.priceEur;
      await sendBookingConfirmationEmail({
        bookingId: updated.id,
        customerName: updated.customerName,
        customerEmail: updated.customerEmail,
        courseTitle: updated.slot.course.title,
        courseType: updated.slot.course.type,
        startsAt: updated.slot.startsAt,
        zoomLink: updated.zoomLink ?? updated.slot.zoomLink,
        priceEur: amount,
        payment: {
          label: updated.slot.course.title,
          amountEur: amount,
          paidAt: new Date(),
          reference: updated.id,
          receiptUrl,
        },
      });
    } catch {
      // email optionnel
    }
  }
  return { found, justConfirmed };
}
