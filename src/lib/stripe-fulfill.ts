import { activateCreditPackFromStripe } from "@/lib/credit-purchase";
import { finalizePaidBooking, paymentIntentIdOf } from "@/lib/payments";
import { getStripeClient } from "@/lib/stripe";

/**
 * Active une session Checkout payée (retour success_url local sans webhook).
 * Idempotent : safe à rappeler si le webhook a déjà traité.
 */
export async function fulfillPaidCheckoutSession(sessionId: string): Promise<{
  ok: boolean;
  kind?: "credit_pack" | "booking";
  error?: string;
}> {
  if (!sessionId) return { ok: false, error: "session manquante" };

  try {
    const stripe = getStripeClient();
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== "paid" && session.status !== "complete") {
      return { ok: false, error: "paiement non confirmé" };
    }

    const type = session.metadata?.type;
    const packId = session.metadata?.packId;
    const memberId = session.metadata?.memberId;
    const bookingId = session.metadata?.bookingId;

    if (type === "credit_pack" && packId && memberId) {
      await activateCreditPackFromStripe({
        packId,
        memberId,
        stripeSessionId: session.id,
        payment: {
          amountEur: typeof session.amount_total === "number" ? session.amount_total / 100 : null,
          paymentIntentId: paymentIntentIdOf(session),
        },
      });
      return { ok: true, kind: "credit_pack" };
    }

    if (bookingId) {
      await finalizePaidBooking(session);
      return { ok: true, kind: "booking" };
    }

    return { ok: false, error: "session sans metadata connue" };
  } catch (error) {
    const message = error instanceof Error ? error.message : "erreur Stripe";
    return { ok: false, error: message };
  }
}
