export const dynamic = "force-dynamic";

import { SiteNav } from "@/components/site-nav";
import { AdminSubnav } from "@/components/admin-subnav";
import { cookies } from "next/headers";
import {
  adminLogin,
  refundBookingPayment,
  updateBookingStatus,
  updateBookingZoomLink,
} from "@/app/actions";
import { RefundNotice } from "@/components/refund-notice";
import { ensureSeedData, formatDateFR } from "@/lib/db";
import { prisma } from "@/lib/prisma";
import { bookingStatusLabelFr, paymentMethodLabelFr } from "@/lib/labels-fr";

const fieldSm = "brand-field rounded px-2 py-1 text-sm";

const CANCELLATION_OUTCOME_LABELS: Record<string, string> = {
  none: "aucun crédit à rendre",
  recredited: "crédit remis sur la carte d’origine",
  recredited_new_credit: "carte expirée : nouveau crédit créé",
  unit_credit: "séance payée à l’unité : crédit créé",
  refunded: "remboursée par Stripe",
};

export default async function AdminReservationsPage({
  searchParams,
}: {
  searchParams: Promise<{ refund?: string }>;
}) {
  await ensureSeedData();
  const params = await searchParams;
  const isLogged = (await cookies()).get("yogaops_admin")?.value === "1";
  if (!isLogged) {
    return (
      <div className="page-shell">
        <SiteNav />
        <main className="mx-auto w-full max-w-xl px-6 py-10">
          <h1 className="text-3xl font-semibold tracking-tight" style={{ color: "var(--brand)" }}>Backoffice prof</h1>
          <form action={adminLogin} className="brand-card mt-6 rounded-xl p-6">
            <input name="pin" type="password" required placeholder="Code admin" className="brand-field w-full rounded-md px-3 py-2 text-sm" />
            <button type="submit" className="brand-btn brand-btn-sm mt-4 rounded-lg px-4 py-2">Se connecter</button>
          </form>
        </main>
      </div>
    );
  }

  const bookings = await prisma.booking.findMany({
    include: { slot: { include: { course: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="page-shell">
      <SiteNav />
      <main className="mx-auto w-full max-w-6xl px-6 py-10">
        <h1 className="text-3xl font-semibold tracking-tight" style={{ color: "var(--brand)" }}>Réservations</h1>
        <AdminSubnav />
        <RefundNotice code={params.refund} />

        <section className="brand-card mt-6 rounded-xl p-6">
          <ul className="space-y-3 text-sm">
            {bookings.map((booking) => (
              <li key={booking.id} className="brand-list-item p-3">
                <p className="opacity-90">
                  {booking.customerName} - {booking.customerEmail} - {booking.slot.course.title} - {formatDateFR(booking.slot.startsAt)}
                </p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-[#eee] px-2 py-0.5">Paiement: {paymentMethodLabelFr(booking.paymentMethod)}</span>
                  <span className={`rounded-full px-2 py-0.5 ${booking.status === "confirmed" ? "brand-badge-ok" : booking.status === "cancelled" ? "brand-badge-muted" : "brand-alert"}`}>
                    Statut: {bookingStatusLabelFr(booking.status)}
                  </span>
                </div>
                <form action={updateBookingZoomLink} className="mt-2 grid gap-2 sm:grid-cols-4">
                  <input type="hidden" name="bookingId" value={booking.id} />
                  <input name="zoomLink" type="url" placeholder="https://zoom.us/j/..." defaultValue={booking.zoomLink ?? booking.slot.zoomLink ?? ""} className={`sm:col-span-3 ${fieldSm}`} />
                  <button type="submit" className="brand-btn-secondary brand-btn-sm rounded-md border px-3 py-1">Enregistrer lien Zoom</button>
                </form>
                <div className="mt-2 flex flex-wrap gap-2">
                  {booking.status !== "confirmed" ? (
                    <form action={updateBookingStatus}>
                      <input type="hidden" name="bookingId" value={booking.id} />
                      <input type="hidden" name="targetStatus" value="confirmed" />
                      <button type="submit" className="brand-btn-secondary brand-btn-sm rounded-md px-3 py-1">Accepter</button>
                    </form>
                  ) : null}
                  {booking.status !== "cancelled" ? (
                    <form action={updateBookingStatus}>
                      <input type="hidden" name="bookingId" value={booking.id} />
                      <input type="hidden" name="targetStatus" value="cancelled" />
                      <button type="submit" className="rounded border border-red-300 bg-red-50 px-3 py-1 text-sm text-red-800 hover:bg-red-100">Annuler</button>
                    </form>
                  ) : null}
                  {booking.stripePaymentIntentId && !booking.refundedAt ? (
                    <form action={refundBookingPayment}>
                      <input type="hidden" name="bookingId" value={booking.id} />
                      <button
                        type="submit"
                        className="rounded border border-[var(--border-soft)] bg-white px-3 py-1 text-sm hover:bg-[var(--beige)]"
                      >
                        Rembourser {booking.amountPaidEur ?? booking.slot.course.priceEur} € (Stripe)
                      </button>
                    </form>
                  ) : null}
                </div>
                {booking.refundedAt ? (
                  <p className="mt-2 text-xs text-[var(--muted)]">
                    Remboursée ({booking.refundedAmountEur ?? ""} €) le {formatDateFR(booking.refundedAt)}
                  </p>
                ) : booking.cancellationOutcome ? (
                  <p className="mt-2 text-xs text-[var(--muted)]">
                    Annulation : {CANCELLATION_OUTCOME_LABELS[booking.cancellationOutcome] ?? booking.cancellationOutcome}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
