"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { BookingStatus, CourseType, LocationType, MemberCreditStatus, PaymentMethod, SubscriptionStatus } from "@/generated/prisma/enums";
import {
  createBlogPostInDb,
  deleteBlogPostInDb,
  updateBlogPostInDb,
} from "@/lib/blog";
import { packMatchesCourseType } from "@/lib/credits";
import { cancelBookingWithPolicy } from "@/lib/booking-cancellation";
import { getCurrentCgvVersion, isChecked, recordConsent } from "@/lib/legal-consent";
import {
  sendBookingCancellationEmails,
  sendBookingConfirmationEmail,
  sendContactEmail,
  sendRefundEmail,
  sendSubscriptionActivationEmail,
} from "@/lib/mail";
import { defaultLandingContent, getLandingContent, isCustomUploadedImage, isStockPlaceholderImage, updateLandingContentInDb, updateLandingFields, type LandingContent } from "@/lib/landing-content";
import { getLegalRevision, saveLegalRevision } from "@/lib/legal-history";
import { getSiteCopy, parseSiteCopy, saveSiteCopy, type SiteCopy } from "@/lib/site-copy";
import { resolveHomepageSectionOrder } from "@/lib/homepage-sections-config";
import { getCurrentMember, isMemberProfileComplete, memberDisplayName } from "@/lib/member-auth";
import { adminError, adminOk, type AdminResult } from "@/lib/admin-result";
import { getOffers } from "@/lib/offers";
import { isReserverSlotCourse, matchCourseBookingGroup } from "@/lib/reserver-config";
import { prisma } from "@/lib/prisma";
import { parseSiteDateTimeLocal, toSiteDateTimeLocalInputValue } from "@/lib/site-timezone";
import { getBaseUrl, getStripeClient } from "@/lib/stripe";
import { resolveOrCreateSharedZoomLink } from "@/lib/booking-zoom";
import { cancelZoomMeeting, createZoomMeeting } from "@/lib/zoom";

const ADMIN_COOKIE = "yogaops_admin";

function toNumber(value: FormDataEntryValue | null, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Crée automatiquement une réservation confirmée pour chaque créneau futur
 * du cours fixé au plan, dans la fenêtre [startsAt, endsAt] de l'abonnement.
 * Envoie un email récapitulatif unique à la cliente.
 */
export async function autoBookSubscriptionSlots(subscriptionId: string): Promise<void> {
  const sub = await prisma.subscription.findUnique({
    where: { id: subscriptionId },
    include: { package: { include: { fixedCourse: true } } },
  });
  if (!sub) return;

  const courseId = sub.package.fixedCourseId ?? sub.fixedCourseId;
  if (!courseId) return; // plan à réservation libre — rien à faire

  const now = new Date();
  const slots = await prisma.timeSlot.findMany({
    where: {
      courseId,
      startsAt: { gt: now, lte: sub.endsAt },
      available: { gt: 0 },
    },
    orderBy: { startsAt: "asc" },
  });

  const bookedSlots: { startsAt: Date; zoomLink?: string | null }[] = [];

  for (const slot of slots) {
    await prisma.$transaction(async (tx) => {
      // Idempotence : ne pas recréer si déjà réservé
      const existing = await tx.booking.findFirst({
        where: {
          customerEmail: sub.customerEmail,
          slotId: slot.id,
          status: { not: BookingStatus.cancelled },
        },
      });
      if (existing) {
        bookedSlots.push({ startsAt: slot.startsAt, zoomLink: slot.zoomLink });
        return;
      }

      await tx.booking.create({
        data: {
          customerName: sub.customerName || sub.customerEmail,
          customerEmail: sub.customerEmail,
          slotId: slot.id,
          subscriptionId: sub.id,
          paymentMethod: PaymentMethod.subscription,
          status: BookingStatus.confirmed,
          // On attache le lien Zoom du créneau s'il existe déjà
          zoomLink: slot.zoomLink ?? null,
        },
      });
      await tx.timeSlot.update({
        where: { id: slot.id },
        data: { available: slot.available - 1, booked: slot.booked + 1 },
      });
      bookedSlots.push({ startsAt: slot.startsAt, zoomLink: slot.zoomLink });
    });
  }

  // Email récapitulatif unique (pas un email par séance)
  if (bookedSlots.length > 0) {
    await sendSubscriptionActivationEmail({
      customerName: sub.customerName || sub.customerEmail,
      customerEmail: sub.customerEmail,
      planName: sub.package.name,
      courseTitle: sub.package.fixedCourse?.title ?? "",
      endsAt: sub.endsAt,
      bookedSlots,
    });
  }
}

/**
 * Annule toutes les réservations futures liées à l'abonnement
 * et restitue les places dans chaque créneau.
 * Exportée pour le webhook Stripe.
 */
export async function cancelFutureBookings(subscriptionId: string): Promise<void> {
  const now = new Date();
  const futureBookings = await prisma.booking.findMany({
    where: {
      subscriptionId,
      status: { not: BookingStatus.cancelled },
      slot: { startsAt: { gt: now } },
    },
    include: { slot: { include: { course: true } } },
  });

  for (const booking of futureBookings) {
    await prisma.$transaction(async (tx) => {
      await tx.booking.update({
        where: { id: booking.id },
        // On efface aussi le lien Zoom de la résa : l'ex-cliente ne pourra pas rejoindre
        data: { status: BookingStatus.cancelled, zoomLink: null },
      });
      await tx.timeSlot.update({
        where: { id: booking.slotId },
        data: {
          available: booking.slot.available + 1,
          booked: Math.max(booking.slot.booked - 1, 0),
        },
      });
    });

    if (booking.status === BookingStatus.confirmed) {
      await sendBookingCancellationEmails({
        bookingId: booking.id,
        customerName: booking.customerName,
        customerEmail: booking.customerEmail,
        courseTitle: booking.slot.course.title,
        startsAt: booking.slot.startsAt,
        cancelledBy: "admin",
      });
    }

    // Supprime le meeting Zoom uniquement si plus aucune autre participante confirmée
    const remaining = await prisma.booking.count({
      where: {
        slotId: booking.slotId,
        status: { not: BookingStatus.cancelled },
        id: { not: booking.id },
      },
    });
    if (remaining === 0 && booking.slot.zoomLink) {
      await cancelZoomMeeting(booking.slot.zoomLink);
      await prisma.timeSlot.update({
        where: { id: booking.slotId },
        data: { zoomLink: null },
      });
    }
  }
}

async function isAdmin(): Promise<boolean> {
  return (await cookies()).get(ADMIN_COOKIE)?.value === "1";
}

function revalidatePublicAndAdmin() {
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
  revalidatePath("/accueil");
  revalidatePath("/a-propos-de-moi");
  revalidatePath("/contact");
  revalidatePath("/cours");
  revalidatePath("/reserver-une-seance");
  revalidatePath("/tarifs");
  revalidatePath("/blog");
  revalidatePath("/blog", "layout");
  revalidatePath("/ateliers");
  revalidatePath("/entreprise");
  revalidatePath("/cgv");
  revalidatePath("/cgu");
  revalidatePath("/mentions-legales");
  revalidatePath("/politique-de-confidentialite");
  revalidatePath("/compte/inscription");
  revalidatePath("/compte/cartes");
  revalidatePath("/compte");
  revalidatePath("/compte/connexion");
  revalidatePath("/compte/profil");
}

export async function reserveSlot(formData: FormData) {
  const slotId = String(formData.get("slotId") ?? "");
  const paymentMethodInput = String(formData.get("paymentMethod") ?? "stripe");
  const creditCardId = String(formData.get("creditCardId") ?? "").trim();

  const member = await getCurrentMember();
  if (!member) {
    redirect(`/compte/connexion?next=${encodeURIComponent("/reserver-une-seance")}`);
  }
  if (!isMemberProfileComplete(member) || !member.profileComplete) {
    redirect(`/compte/profil?next=${encodeURIComponent("/reserver-une-seance")}`);
  }

  const customerName = memberDisplayName(member);
  const customerEmail = member.email.toLowerCase();

  if (!slotId) return;

  // Case CGV obligatoire (en plus de l'attribut `required` côté navigateur).
  if (!isChecked(formData.get("acceptCgv"))) {
    const returnTo = String(formData.get("returnTo") ?? "");
    const base = returnTo.startsWith("/reserver-une-seance?")
      ? returnTo
      : "/reserver-une-seance?";
    const sep = base.endsWith("?") ? "" : "&";
    redirect(`${base}${sep}error=cgv_required#finaliser-reservation`);
  }
  const cgvVersion = await getCurrentCgvVersion();

  const paymentMethod =
    paymentMethodInput === "credit_pack"
      ? PaymentMethod.credit_pack
      : PaymentMethod.stripe;

  if (
    paymentMethodInput === "subscription" ||
    paymentMethodInput === "on_site" ||
    paymentMethodInput === "trial"
  ) {
    throw new Error(
      "Ce mode de paiement n'est plus disponible. Utilisez une carte de crédits ou le paiement CB.",
    );
  }

  const txResult = await prisma.$transaction(async (tx) => {
    const slot = await tx.timeSlot.findUnique({
      where: { id: slotId },
      include: { course: true },
    });

    if (!slot) {
      return { error: "slot_unavailable" as const };
    }

    // Réservation déjà existante de cette membre sur ce créneau.
    const existing = await tx.booking.findFirst({
      where: {
        slotId,
        memberId: member.id,
        status: { in: [BookingStatus.pending, BookingStatus.confirmed] },
      },
      select: { id: true },
    });
    if (existing) {
      return { error: "already_booked" as const };
    }

    if (slot.available <= 0) {
      return { error: "slot_unavailable" as const };
    }

    if (paymentMethod === PaymentMethod.stripe && !slot.course.acceptsUnitPayment) {
      throw new Error("Ce cours n'accepte pas le paiement à la séance.");
    }
    if (paymentMethod === PaymentMethod.credit_pack && !slot.course.acceptsCreditPayment) {
      throw new Error("Ce cours n'accepte pas les cartes de crédits.");
    }

    let memberCreditCardId: string | undefined;

    if (paymentMethod === PaymentMethod.credit_pack) {
      if (!creditCardId) {
        throw new Error("Choisissez une carte de crédits.");
      }
      const card = await tx.memberCreditCard.findFirst({
        where: {
          id: creditCardId,
          memberId: member.id,
          status: MemberCreditStatus.active,
          remainingCredits: { gt: 0 },
          expiresAt: { gt: slot.startsAt },
        },
        include: { pack: true },
      });
      if (!card) {
        throw new Error("Carte de crédits invalide ou expirée.");
      }
      if (!packMatchesCourseType(card.pack.eligibility, slot.course.type, slot.course.isDiscovery)) {
        throw new Error("Cette carte n'est pas valable pour ce type de cours.");
      }

      const nextRemaining = card.remainingCredits - 1;
      await tx.memberCreditCard.update({
        where: { id: card.id },
        data: {
          remainingCredits: nextRemaining,
          status:
            nextRemaining <= 0 ? MemberCreditStatus.exhausted : MemberCreditStatus.active,
        },
      });
      memberCreditCardId = card.id;
    }

    await tx.timeSlot.update({
      where: { id: slotId },
      data: { available: slot.available - 1, booked: slot.booked + 1 },
    });

    const created = await tx.booking.create({
      data: {
        customerName,
        customerEmail,
        slotId,
        memberId: member.id,
        memberCreditCardId,
        paymentMethod,
        status:
          paymentMethod === PaymentMethod.credit_pack
            ? BookingStatus.confirmed
            : BookingStatus.pending,
      },
      include: { slot: { include: { course: true } } },
    });
    await recordConsent(tx, {
      memberId: member.id,
      memberEmail: customerEmail,
      kind: "cgv",
      subject: "booking",
      subjectId: created.id,
      cgv: cgvVersion,
    });
    return { booking: created };
  });

  if ("error" in txResult) {
    // On revient sur le même créneau (returnTo limité à cette page, pas de redirection externe).
    const returnTo = String(formData.get("returnTo") ?? "");
    const base = returnTo.startsWith("/reserver-une-seance?")
      ? returnTo
      : "/reserver-une-seance?";
    const sep = base.endsWith("?") ? "" : "&";
    redirect(`${base}${sep}error=${txResult.error}#reservation-message`);
  }
  const { booking } = txResult;

  if (paymentMethod === PaymentMethod.credit_pack) {
    // Réservation confirmée : on crée (ou réutilise) le lien Zoom du créneau, comme pour Stripe.
    let zoomLink: string | null = booking.slot.zoomLink ?? null;
    try {
      zoomLink = await prisma.$transaction(
        async (tx) => {
          const link = await resolveOrCreateSharedZoomLink(tx, {
            bookingId: booking.id,
            slotId: booking.slotId,
            courseTitle: booking.slot.course.title,
            slotStartsAt: booking.slot.startsAt,
            durationMin: booking.slot.course.durationMin,
            location: booking.slot.course.location,
            bookingZoomLink: booking.zoomLink,
          });
          if (link) {
            await tx.booking.update({
              where: { id: booking.id },
              data: { zoomLink: link },
            });
          }
          return link;
        },
        { timeout: 20000 },
      );
    } catch {
      // la réservation reste valide ; le lien pourra être renseigné dans le backoffice
    }

    try {
      await sendBookingConfirmationEmail({
        bookingId: booking.id,
        customerEmail,
        customerName,
        courseTitle: booking.slot.course.title,
        courseType: booking.slot.course.type,
        startsAt: booking.slot.startsAt,
        zoomLink,
        priceEur: 0,
      });
    } catch {
      // email optionnel
    }
    revalidatePath("/reserver-une-seance");
    revalidatePath("/compte");
    revalidatePath("/admin");
    redirect(`/confirmation?bookingId=${booking.id}`);
  }

  if (paymentMethod === PaymentMethod.stripe) {
    try {
      const stripe = getStripeClient();
      const baseUrl = getBaseUrl();
      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        customer_email: customerEmail,
        success_url: `${baseUrl}/confirmation?bookingId=${booking.id}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/confirmation?bookingId=${booking.id}&cancelled=1`,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "eur",
              unit_amount: booking.slot.course.priceEur * 100,
              product_data: {
                name: `${booking.slot.course.title} - YogaOps`,
              },
            },
          },
        ],
        // Reçu envoyé par Stripe à la cliente (en plus de notre e-mail de confirmation + reçu).
        payment_intent_data: { receipt_email: customerEmail },
        metadata: { bookingId: booking.id, slotId, memberId: member.id },
      });

      if (!session.url) {
        throw new Error("Stripe Checkout: URL de paiement absente.");
      }
      redirect(session.url);
    } catch (err) {
      if (isRedirectError(err)) {
        throw err;
      }
      await prisma.$transaction(async (tx) => {
        await tx.booking.update({
          where: { id: booking.id },
          data: { status: "cancelled" },
        });
        const slot = await tx.timeSlot.findUnique({ where: { id: slotId } });
        if (!slot) return;
        await tx.timeSlot.update({
          where: { id: slot.id },
          data: { available: slot.available + 1, booked: Math.max(slot.booked - 1, 0) },
        });
      });
      redirect(`/reserver-une-seance?error=stripe_checkout`);
    }
  }

  revalidatePath("/reserver-une-seance");
  revalidatePath("/admin");
  redirect(`/confirmation?bookingId=${booking.id}`);
}

export async function buySubscriptionStripe(formData: FormData) {
  const packageId = String(formData.get("packageId") ?? "");
  const customerName = String(formData.get("customerName") ?? "").trim();
  const customerEmail = String(formData.get("customerEmail") ?? "").trim().toLowerCase();

  if (!packageId || !customerEmail || !customerName) return redirect("/tarifs");

  const pkg = await prisma.packagePlan.findUnique({
    where: { id: packageId },
    select: {
      id: true, name: true, priceEur: true, validityDays: true,
      sessionCount: true, stripePriceId: true, billingIntervalMonths: true,
      fixedCourseId: true,
    },
  });
  if (!pkg || !pkg.id) return redirect("/tarifs");

  const stripe = getStripeClient();
  const baseUrl = getBaseUrl();

  // Renouvellement manuel uniquement : toujours un paiement unique (pas de reconduction auto Stripe).
  const endsAt = new Date(Date.now() + pkg.validityDays * 24 * 60 * 60 * 1000);

  const subscription = await prisma.subscription.create({
    data: {
      customerEmail,
      customerName,
      status: SubscriptionStatus.pending,
      paymentMethod: PaymentMethod.stripe,
      packageId: pkg.id,
      fixedCourseId: pkg.fixedCourseId ?? null,
      endsAt,
    },
  });

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: customerEmail,
    success_url: `${baseUrl}/reserver-une-seance?subscriptionId=${subscription.id}&email=${encodeURIComponent(
      customerEmail
    )}`,
    cancel_url: `${baseUrl}/reserver-une-seance?subscriptionId=${subscription.id}&email=${encodeURIComponent(
      customerEmail
    )}`,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "eur",
          unit_amount: pkg.priceEur * 100,
          product_data: { name: `${pkg.name} - YogaOps` },
        },
      },
    ],
    metadata: { subscriptionId: subscription.id },
  });

  if (session.url) redirect(session.url);
  redirect("/tarifs");
}

export async function cancelSubscription(formData: FormData) {
  const subscriptionId = String(formData.get("subscriptionId") ?? "");
  const customerEmail = String(formData.get("customerEmail") ?? "").trim().toLowerCase();
  if (!subscriptionId || !customerEmail) return;

  const sub = await prisma.subscription.findFirst({
    where: {
      id: subscriptionId,
      OR: [{ customerEmail }, { customerEmail: customerEmail }],
      status: SubscriptionStatus.active,
    },
  });
  if (!sub) return;

  // Si abonnement Stripe récurrent → programmer la résiliation en fin de période
  if (sub.stripeSubscriptionId) {
    const stripe = getStripeClient();
    await stripe.subscriptions.update(sub.stripeSubscriptionId, {
      cancel_at_period_end: true,
    });
    await prisma.subscription.update({
      where: { id: subscriptionId },
      data: { cancelAtPeriodEnd: true },
    });
    // Les places restent réservées jusqu'à la fin de la période
  } else {
    // Annulation immédiate (paiement unique) → libérer les places futures
    await cancelFutureBookings(subscriptionId);
    await prisma.subscription.update({
      where: { id: subscriptionId },
      data: { status: SubscriptionStatus.cancelled },
    });
  }

  revalidatePath("/abonnement");
  revalidatePath("/admin/abonnements");
}

export async function adminLogin(formData: FormData) {
  const pin = String(formData.get("pin") ?? "");
  const expected = process.env.ADMIN_BACKOFFICE_PIN;
  if (!expected) throw new Error("ADMIN_BACKOFFICE_PIN non configuré");
  if (pin !== expected) return;
  (await cookies()).set(ADMIN_COOKIE, "1", { httpOnly: true, sameSite: "lax" });
  revalidatePath("/admin");
}

export async function adminLogout() {
  (await cookies()).delete(ADMIN_COOKIE);
  revalidatePath("/admin");
}

export async function createCourse(formData: FormData) {
  if (!(await isAdmin())) return;

  const type = String(formData.get("type") ?? "collectif");
  const location = String(formData.get("location") ?? "en_ligne");
  const priceEur = toNumber(formData.get("priceEur"), 15);
  const durationMin = toNumber(formData.get("durationMin"), 60);
  const capacity = toNumber(formData.get("capacity"), type === "individuel" ? 1 : 10);
  const isWorkshop = formData.getAll("isWorkshop").includes("1");
  const isDiscovery = formData.getAll("isDiscovery").includes("1");
  const acceptsUnitPayment = formData.getAll("acceptsUnitPayment").includes("1");
  const acceptsCreditPayment = formData.getAll("acceptsCreditPayment").includes("1");

  await prisma.course.create({
    data: {
      title: String(formData.get("title") ?? "Nouveau cours"),
      description: String(formData.get("description") ?? ""),
      benefits: String(formData.get("benefits") ?? ""),
      coverImage: String(formData.get("coverImage") ?? ""),
      type: type === "individuel" ? CourseType.individuel : CourseType.collectif,
      location: location === "presentiel" ? LocationType.presentiel : LocationType.en_ligne,
      priceEur,
      durationMin,
      capacity,
      isWorkshop,
      isDiscovery,
      acceptsUnitPayment,
      acceptsCreditPayment,
    },
  });

  revalidatePublicAndAdmin();
  redirect("/admin/cours?created=1");
}
export async function createPackage(formData: FormData) {
  if (!(await isAdmin())) return;

  const allowedCourseTypeRaw = String(formData.get("allowedCourseType") ?? "");
  const allowedCourseType =
    allowedCourseTypeRaw === "individuel"
      ? CourseType.individuel
      : allowedCourseTypeRaw === "collectif"
        ? CourseType.collectif
        : null;

  const name = String(formData.get("name") ?? "Nouvel abonnement");
  const description = String(formData.get("description") ?? "");
  const priceEur = toNumber(formData.get("priceEur"), 79);
  const sessionCount = toNumber(formData.get("sessionCount"), 1);
  const billingIntervalMonthsRaw = toNumber(formData.get("billingIntervalMonths"), 0);
  const billingIntervalMonths = [3, 6, 12].includes(billingIntervalMonthsRaw)
    ? billingIntervalMonthsRaw
    : null;
  const validityDays = billingIntervalMonths
    ? billingIntervalMonths * 30
    : toNumber(formData.get("validityDays"), 30);

  // Pas de prix Stripe récurrent : renouvellement manuel uniquement (paiement unique).
  const stripePriceId: string | null = null;

  const fixedCourseIdRaw = String(formData.get("fixedCourseId") ?? "").trim();
  let fixedCourseId = fixedCourseIdRaw || null;

  // ── Auto-planification : crée le cours + les créneaux hebdomadaires ──────────
  const scheduleDayRaw = toNumber(formData.get("scheduleDayOfWeek"), -1);
  const scheduleTime = String(formData.get("scheduleTime") ?? "").trim();   // "HH:MM"
  const scheduleCapacity = toNumber(formData.get("scheduleCapacity"), 10);
  const scheduleLocation = String(formData.get("scheduleLocation") ?? "en_ligne");
  const scheduleDurationMin = toNumber(formData.get("scheduleDurationMin"), 60);
  const dayNames = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

  if (scheduleDayRaw >= 0 && scheduleDayRaw <= 6 && scheduleTime) {
    const [hh, mm] = scheduleTime.split(":").map(Number);
    const isOnline = scheduleLocation !== "presentiel";

    // Crée un cours dédié à ce plan
    const course = await prisma.course.create({
      data: {
        title: `${name} — ${dayNames[scheduleDayRaw]} ${scheduleTime}`,
        description,
        type: allowedCourseType ?? CourseType.collectif,
        location: isOnline ? LocationType.en_ligne : LocationType.presentiel,
        durationMin: scheduleDurationMin,
        priceEur,
        capacity: scheduleCapacity,
        isWorkshop: false,
      },
    });
    fixedCourseId = course.id;

    // Génère tous les créneaux hebdomadaires sur la durée du plan
    const horizonDays = validityDays + 14; // un peu de marge
    const now = new Date();
    const slotDates: Date[] = [];

    const cursor = new Date(now);
    cursor.setHours(hh, mm, 0, 0);
    while (cursor.getDay() !== scheduleDayRaw) {
      cursor.setDate(cursor.getDate() + 1);
    }
    if (cursor <= now) cursor.setDate(cursor.getDate() + 7);

    const horizon = new Date(now);
    horizon.setDate(horizon.getDate() + horizonDays);

    while (cursor <= horizon) {
      slotDates.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 7);
    }

    // Crée chaque créneau et génère le lien Zoom si en ligne
    for (const startsAt of slotDates) {
      let zoomLink: string | null = null;
      if (isOnline) {
        zoomLink = await createZoomMeeting({
          topic: `${course.title}`,
          startTime: startsAt,
          durationMin: scheduleDurationMin,
        });
      }
      await prisma.timeSlot.create({
        data: {
          courseId: course.id,
          startsAt,
          available: scheduleCapacity,
          zoomLink,
        },
      });
    }
  }
  // ─────────────────────────────────────────────────────────────────────────────

  await prisma.packagePlan.create({
    data: {
      name,
      description,
      priceEur,
      sessionCount,
      validityDays,
      allowedCourseType,
      billingIntervalMonths,
      stripePriceId,
      fixedCourseId,
    },
  });

  revalidatePublicAndAdmin();
}

const SESSION_EXPIRED = adminError("Session expirée. Reconnectez-vous au backoffice.");

export async function createSlot(formData: FormData): Promise<AdminResult> {
  if (!(await isAdmin())) return SESSION_EXPIRED;

  const courseId = String(formData.get("courseId") ?? "");
  const startsAt = String(formData.get("startsAt") ?? "");
  const available = toNumber(formData.get("available"), 1);
  if (!courseId || !startsAt) return adminError("Choisissez un cours et une date.");
  if (available < 1) return adminError("Le nombre de places doit être d'au moins 1.");

  try {
    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course || !course.isActive || !isReserverSlotCourse(course)) {
      return adminError("Ce cours n'est pas disponible pour des créneaux.");
    }

    const start = parseSiteDateTimeLocal(startsAt);
    const existing = await prisma.timeSlot.findUnique({
      where: { courseId_startsAt: { courseId, startsAt: start } },
      select: { id: true },
    });
    if (existing) return adminError("Un créneau existe déjà pour ce cours à cette date et cette heure.");

    await prisma.timeSlot.create({
      data: { courseId, startsAt: start, available, booked: 0 },
    });
  } catch (error) {
    console.error("[createSlot]", error);
    return adminError("Le créneau n'a pas pu être créé. Réessayez.");
  }

  revalidatePublicAndAdmin();
  return adminOk("Créneau créé.");
}

/** Crée le même créneau chaque semaine (même jour / heure) pendant N semaines. */
export async function createWeeklySlots(formData: FormData): Promise<AdminResult> {
  if (!(await isAdmin())) return SESSION_EXPIRED;

  const courseId = String(formData.get("courseId") ?? "");
  const startsAtRaw = String(formData.get("startsAt") ?? "");
  const weeks = Math.min(Math.max(toNumber(formData.get("weeks"), 1), 1), 52);
  const available = toNumber(formData.get("available"), 1);
  if (!courseId || !startsAtRaw) return adminError("Choisissez un cours et une date de départ.");
  if (available < 1) return adminError("Le nombre de places doit être d'au moins 1.");

  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course || !course.isActive || !isReserverSlotCourse(course)) {
    return adminError("Ce cours n'est pas disponible pour des créneaux.");
  }

  const first = parseSiteDateTimeLocal(startsAtRaw);
  const firstLocal = toSiteDateTimeLocalInputValue(first);
  const [datePart, timePart = "00:00"] = firstLocal.split("T");
  const [year, month, day] = datePart.split("-").map(Number);

  const rows = Array.from({ length: weeks }, (_, i) => {
    const cursor = new Date(Date.UTC(year, month - 1, day + i * 7));
    const y = cursor.getUTCFullYear();
    const m = String(cursor.getUTCMonth() + 1).padStart(2, "0");
    const d = String(cursor.getUTCDate()).padStart(2, "0");
    return {
      courseId,
      startsAt: parseSiteDateTimeLocal(`${y}-${m}-${d}T${timePart}`),
      available,
      booked: 0,
    };
  });

  let created = 0;
  try {
    for (const row of rows) {
      const existing = await prisma.timeSlot.findUnique({
        where: {
          courseId_startsAt: { courseId: row.courseId, startsAt: row.startsAt },
        },
        select: { id: true },
      });
      if (existing) continue;
      await prisma.timeSlot.create({ data: row });
      created += 1;
    }
  } catch (error) {
    console.error("[createWeeklySlots]", error);
    revalidatePublicAndAdmin();
    return adminError(
      created > 0
        ? `La série s'est arrêtée après ${created} créneau${created > 1 ? "x" : ""} créé${created > 1 ? "s" : ""}. Réessayez.`
        : "La série de créneaux n'a pas pu être créée. Réessayez.",
    );
  }

  revalidatePublicAndAdmin();
  if (created === 0) {
    return adminError("Aucun créneau créé : ils existent déjà pour ces dates.");
  }
  const skipped = rows.length - created;
  return adminOk(
    `${created} créneau${created > 1 ? "x" : ""} créé${created > 1 ? "s" : ""}${
      skipped > 0 ? ` (${skipped} déjà existant${skipped > 1 ? "s" : ""})` : ""
    }.`,
  );
}

async function slotIsLocked(slotId: string): Promise<boolean> {
  const slot = await prisma.timeSlot.findUnique({
    where: { id: slotId },
    select: { booked: true },
  });
  if (!slot) return true;
  if (slot.booked > 0) return true;

  const activeBookings = await prisma.booking.count({
    where: {
      slotId,
      status: { in: [BookingStatus.pending, BookingStatus.confirmed] },
    },
  });
  return activeBookings > 0;
}

export async function updateCourse(formData: FormData) {
  if (!(await isAdmin())) return;
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const type = String(formData.get("type") ?? "collectif");
  const location = String(formData.get("location") ?? "en_ligne");
  const isWorkshop = formData.getAll("isWorkshop").includes("1");
  const isDiscovery = formData.getAll("isDiscovery").includes("1");
  const acceptsUnitPayment = formData.getAll("acceptsUnitPayment").includes("1");
  const acceptsCreditPayment = formData.getAll("acceptsCreditPayment").includes("1");

  const title = String(formData.get("title") ?? "").trim();
  const durationMin = toNumber(formData.get("durationMin"), 60);
  const priceEur = toNumber(formData.get("priceEur"), 15);
  const capacity = toNumber(formData.get("capacity"), 10);

  // Retour clair à la prof : message de confirmation ou d'erreur sur la page Cours.
  if (!title) redirect(`/admin/cours?error=title&course=${id}#course-${id}`);
  if (durationMin < 1 || priceEur < 0 || capacity < 1) {
    redirect(`/admin/cours?error=values&course=${id}#course-${id}`);
  }

  try {
    const description = String(formData.get("description") ?? "").trim();
    const coverImage = String(formData.get("coverImage") ?? "").trim();
    await prisma.course.update({
      where: { id },
      data: {
        title,
        description,
        benefits: String(formData.get("benefits") ?? "").trim(),
        coverImage,
        type: type === "individuel" ? CourseType.individuel : CourseType.collectif,
        location: location === "presentiel" ? LocationType.presentiel : LocationType.en_ligne,
        durationMin,
        priceEur,
        capacity,
        isWorkshop,
        isDiscovery,
        acceptsUnitPayment,
        acceptsCreditPayment,
      },
    });
    if (!isWorkshop && !isDiscovery) {
      const landing = await getLandingContent();
      const group = matchCourseBookingGroup(
        { type: type === "individuel" ? "individuel" : "collectif", title },
        landing.reserverTechWomenMatch,
      );
      const offers = await getOffers(landing);
      if (offers[group].course?.id === id) {
        const patch: Partial<LandingContent> = {};
        if (group === "collective") patch.offerCollectiveDescription = description;
        else if (group === "techWomen") patch.offerTechDescription = description;
        else patch.offerIndividualDescription = description;
        if (isCustomUploadedImage(coverImage)) {
          if (group === "collective") patch.collectiveOfferImageUrl = coverImage;
          else if (group === "techWomen") patch.techWomenOfferImageUrl = coverImage;
          else patch.individualOfferImageUrl = coverImage;
        }
        await updateLandingFields(patch);
      }
    }
  } catch (error) {
    console.error("[updateCourse]", error);
    redirect(`/admin/cours?error=update&course=${id}#course-${id}`);
  }

  revalidatePublicAndAdmin();
  redirect(`/admin/cours?saved=${id}#course-${id}`);
}

/**
 * Admin « Réserver une séance » : modifie l'un des trois cours proposés.
 * Une seule saisie met à jour l'accueil, la page Réserver et la page Tarifs :
 * - textes (public, titre de carte, description, horaires) → contenu du site ;
 * - nom, durée, places, prix → cours réservable correspondant (créé s'il a disparu).
 */
export async function updateOffer(formData: FormData) {
  if (!(await isAdmin())) redirect("/admin");

  const group = String(formData.get("group") ?? "");
  if (group !== "collective" && group !== "techWomen" && group !== "individual") {
    redirect("/admin/reserver");
  }
  const back = (query: string) => redirect(`/admin/reserver?${query}#offer-${group}`);

  const courseTitle = String(formData.get("courseTitle") ?? "").trim();
  const durationMin = toNumber(formData.get("durationMin"), 0);
  const capacity = toNumber(formData.get("capacity"), 0);
  const priceEur = toNumber(formData.get("priceEur"), -1);
  const cardTitle = String(formData.get("cardTitle") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const schedule = String(formData.get("schedule") ?? "").trim();
  const creditsText = String(formData.get("creditsText") ?? "").trim();

  if (!courseTitle || !cardTitle) back(`offer_error=missing&offer=${group}`);
  if (durationMin < 1 || capacity < 1 || priceEur < 0) back(`offer_error=values&offer=${group}`);

  let failure = "";
  try {
    const landing = await getLandingContent();
    // Le nom doit rester classé dans le bon cours (le cours du vendredi contient « vendredi »).
    const classified = matchCourseBookingGroup(
      { type: group === "individual" ? "individuel" : "collectif", title: courseTitle },
      landing.reserverTechWomenMatch,
    );
    if (group === "techWomen" && classified !== "techWomen") failure = "keyword";
    if (group === "collective" && classified === "techWomen") failure = "keyword_collective";
    if (failure) throw new Error(failure);

    const offers = await getOffers(landing);
    const existing = offers[group].course;
    const data = {
      title: courseTitle,
      description,
      durationMin,
      capacity,
      priceEur,
    };
    if (existing) {
      await prisma.course.update({ where: { id: existing.id }, data });
    } else {
      await prisma.course.create({
        data: {
          ...data,
          type: group === "individual" ? CourseType.individuel : CourseType.collectif,
          location: LocationType.en_ligne,
        },
      });
    }

    if (group === "collective") {
      await updateLandingFields({
        offerCollectiveTitle: cardTitle,
        offerCollectiveDescription: description,
        offerCollectiveSchedule: schedule,
        offerCollectiveCredits: creditsText,
      });
    } else if (group === "techWomen") {
      await updateLandingFields({
        offerTechTitle: cardTitle,
        offerTechDescription: description,
        offerTechSchedule: schedule,
        offerTechCredits: creditsText,
      });
    } else {
      await updateLandingFields({
        offerIndividualTitle: cardTitle,
        offerIndividualDescription: description,
        offerIndividualSchedule: schedule,
        offerIndividualCredits: creditsText,
      });
    }
  } catch (error) {
    if (!failure) {
      console.error("[updateOffer]", error);
      failure = "save";
    }
  }
  if (failure) back(`offer_error=${failure}&offer=${group}`);

  revalidatePublicAndAdmin();
  back(`offer_saved=${group}`);
}

export async function deleteCourse(formData: FormData) {
  if (!(await isAdmin())) return;
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  let outcome: "deleted" | "archived";
  try {
    const [bookingCount, planCount] = await Promise.all([
      prisma.booking.count({ where: { slot: { courseId: id } } }),
      prisma.packagePlan.count({ where: { fixedCourseId: id } }),
    ]);

    if (bookingCount > 0 || planCount > 0) {
      // Des réservations (ou un abonnement) existent : on garde l'historique et on retire le cours du site.
      await prisma.course.update({ where: { id }, data: { isActive: false } });
      outcome = "archived";
    } else {
      await prisma.$transaction(async (tx) => {
        await tx.timeSlot.deleteMany({ where: { courseId: id } });
        await tx.course.delete({ where: { id } });
      });
      outcome = "deleted";
    }
  } catch (error) {
    console.error("[deleteCourse]", error);
    redirect("/admin/cours?error=delete");
  }

  revalidatePublicAndAdmin();
  redirect(`/admin/cours?${outcome}=1`);
}
export async function updatePackage(formData: FormData) {
  if (!(await isAdmin())) return;
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const allowedCourseTypeRaw = String(formData.get("allowedCourseType") ?? "");
  const allowedCourseType =
    allowedCourseTypeRaw === "individuel"
      ? CourseType.individuel
      : allowedCourseTypeRaw === "collectif"
        ? CourseType.collectif
        : null;

  const fixedCourseIdRaw = String(formData.get("fixedCourseId") ?? "").trim();

  await prisma.packagePlan.update({
    where: { id },
    data: {
      name: String(formData.get("name") ?? "").trim(),
      description: String(formData.get("description") ?? "").trim(),
      priceEur: toNumber(formData.get("priceEur"), 79),
      sessionCount: toNumber(formData.get("sessionCount"), 1),
      validityDays: toNumber(formData.get("validityDays"), 30),
      allowedCourseType,
      fixedCourseId: fixedCourseIdRaw || null,
    },
  });
  revalidatePublicAndAdmin();
}

export async function deletePackage(formData: FormData) {
  if (!(await isAdmin())) return;
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  await prisma.packagePlan.delete({ where: { id } });
  revalidatePublicAndAdmin();
}

export async function updateSlot(formData: FormData): Promise<AdminResult> {
  if (!(await isAdmin())) return SESSION_EXPIRED;
  const id = String(formData.get("id") ?? "");
  if (!id) return adminError("Créneau introuvable.");

  try {
    const locked = await slotIsLocked(id);
    const zoomLinkRaw = formData.has("zoomLink")
      ? String(formData.get("zoomLink") ?? "").trim()
      : undefined;

    if (locked) {
      // Créneau déjà réservé : seule la mise à jour du lien Zoom est autorisée.
      if (zoomLinkRaw === undefined) {
        return adminError("Ce créneau a déjà des réservations : seul le lien Zoom peut être modifié.");
      }
      await prisma.timeSlot.update({
        where: { id },
        data: { zoomLink: zoomLinkRaw || null },
      });
      if (zoomLinkRaw) {
        await prisma.booking.updateMany({
          where: { slotId: id, status: BookingStatus.confirmed },
          data: { zoomLink: zoomLinkRaw },
        });
      }
      revalidatePublicAndAdmin();
      return adminOk("Modification enregistrée (lien Zoom).");
    }

    const startsAt = String(formData.get("startsAt") ?? "");
    const available = toNumber(formData.get("available"), 0);
    const booked = toNumber(formData.get("booked"), 0);

    await prisma.timeSlot.update({
      where: { id },
      data: {
        startsAt: startsAt ? parseSiteDateTimeLocal(startsAt) : undefined,
        available: Math.max(available, 0),
        booked: Math.max(booked, 0),
        ...(zoomLinkRaw !== undefined ? { zoomLink: zoomLinkRaw || null } : {}),
      },
    });

    // Propager le lien Zoom à toutes les réservations confirmées du créneau
    if (zoomLinkRaw) {
      await prisma.booking.updateMany({
        where: { slotId: id, status: BookingStatus.confirmed },
        data: { zoomLink: zoomLinkRaw },
      });
    }
  } catch (error) {
    console.error("[updateSlot]", error);
    return adminError(
      "La modification n'a pas pu être enregistrée (un créneau existe peut-être déjà à cette date). Réessayez.",
    );
  }

  revalidatePublicAndAdmin();
  return adminOk("Modification enregistrée.");
}

export async function deleteSlot(formData: FormData): Promise<AdminResult> {
  if (!(await isAdmin())) return SESSION_EXPIRED;
  const id = String(formData.get("id") ?? "");
  if (!id) return adminError("Créneau introuvable.");

  try {
    if (await slotIsLocked(id)) {
      return adminError("Suppression impossible : ce créneau a déjà des réservations.");
    }
    await prisma.timeSlot.delete({ where: { id } });
  } catch (error) {
    console.error("[deleteSlot]", error);
    return adminError("Le créneau n'a pas pu être supprimé. Réessayez.");
  }

  revalidatePublicAndAdmin();
  return adminOk("Créneau supprimé.");
}
export async function updateBookingStatus(formData: FormData) {
  if (!(await isAdmin())) return;
  const bookingId = String(formData.get("bookingId") ?? "");
  const targetStatus = String(formData.get("targetStatus") ?? "");
  if (!bookingId || !targetStatus) return;

  // Annulation par YogaOps : la séance est recréditée automatiquement (crédit remis sur la carte,
  // ou crédit créé pour une séance payée à l'unité) ; le remboursement se fait à part si aucun
  // report ne convient (bouton « Rembourser »).
  if (targetStatus === "cancelled") {
    await cancelBookingWithPolicy({ bookingId, actor: "admin" });
    revalidatePublicAndAdmin();
    return;
  }

  if (targetStatus === "confirmed") {
    let confirmedMail = null as Parameters<typeof sendBookingConfirmationEmail>[0] | null;

    await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { slot: { include: { course: true } } },
      });
      if (!booking || booking.status === "confirmed") return;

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
        data: { status: "confirmed", zoomLink: zoomLink ?? undefined },
      });

      confirmedMail = {
        bookingId: booking.id,
        customerName: booking.customerName,
        customerEmail: booking.customerEmail,
        courseTitle: booking.slot.course.title,
        courseType: booking.slot.course.type,
        startsAt: booking.slot.startsAt,
        zoomLink,
        priceEur: booking.slot.course.priceEur,
      };
    });

    if (confirmedMail) {
      try {
        await sendBookingConfirmationEmail(confirmedMail);
      } catch {
        // email optionnel
      }
    }
  }

  revalidatePublicAndAdmin();
}
/**
 * Remboursement Stripe intégral d'une séance payée à l'unité (admin) :
 * annulation par YogaOps sans report possible, erreur de paiement ou paiement en double.
 * Annule la réservation si elle ne l'est pas déjà et retire le crédit éventuellement créé à l'annulation.
 */
export async function refundBookingPayment(formData: FormData) {
  if (!(await isAdmin())) return;
  const bookingId = String(formData.get("bookingId") ?? "");
  if (!bookingId) return;

  const done = (code: string): never => {
    revalidatePublicAndAdmin();
    redirect(`/admin/reservations?refund=${code}`);
  };

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { slot: { include: { course: true } } },
  });
  if (!booking) return done("not_found");
  if (booking.refundedAt) return done("already_refunded");
  if (!booking.stripePaymentIntentId) return done("no_payment");

  const compensation = booking.compensationCardId
    ? await prisma.memberCreditCard.findUnique({ where: { id: booking.compensationCardId } })
    : null;
  if (compensation && compensation.remainingCredits < compensation.totalCredits) {
    return done("credit_used");
  }

  const amount = booking.amountPaidEur ?? booking.slot.course.priceEur;
  try {
    await getStripeClient().refunds.create({
      payment_intent: booking.stripePaymentIntentId,
      amount: Math.round(amount * 100),
      metadata: { bookingId: booking.id },
    });
  } catch (error) {
    console.error("[refundBookingPayment]", error);
    return done("stripe_error");
  }

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    if (booking.status !== BookingStatus.cancelled) {
      await tx.booking.update({
        where: { id: booking.id },
        data: {
          status: BookingStatus.cancelled,
          cancelledAt: now,
          cancelledBy: "admin",
          cancellationOutcome: "refunded",
        },
      });
      await tx.timeSlot.update({
        where: { id: booking.slotId },
        data: {
          available: booking.slot.available + 1,
          booked: Math.max(booking.slot.booked - 1, 0),
        },
      });
    } else {
      await tx.booking.update({
        where: { id: booking.id },
        data: { cancellationOutcome: "refunded" },
      });
    }
    if (compensation) {
      await tx.memberCreditCard.update({
        where: { id: compensation.id },
        data: { remainingCredits: 0, status: MemberCreditStatus.expired },
      });
    }
    await tx.booking.update({
      where: { id: booking.id },
      data: { refundedAt: now, refundedAmountEur: amount },
    });
  });

  await sendRefundEmail({
    customerName: booking.customerName,
    customerEmail: booking.customerEmail,
    label: booking.slot.course.title,
    amountEur: amount,
    reason:
      "Votre séance a été remboursée en totalité. La réservation est annulée et aucun crédit ne vous est dû en plus.",
  });

  return done("ok");
}
export async function updateBookingZoomLink(formData: FormData) {
  if (!(await isAdmin())) return;

  const bookingId = String(formData.get("bookingId") ?? "");
  const zoomLinkRaw = String(formData.get("zoomLink") ?? "").trim();
  if (!bookingId) return;

  await prisma.booking.update({
    where: { id: bookingId },
    data: { zoomLink: zoomLinkRaw || null },
  });

  revalidatePublicAndAdmin();
  revalidatePath("/confirmation");
}

export async function updateSubscriptionStatus(formData: FormData) {
  if (!(await isAdmin())) return;
  const subscriptionId = String(formData.get("subscriptionId") ?? "");
  const targetStatus = String(formData.get("targetStatus") ?? "");
  if (!subscriptionId || !targetStatus) return;

  if (
    targetStatus !== SubscriptionStatus.pending &&
    targetStatus !== SubscriptionStatus.active &&
    targetStatus !== SubscriptionStatus.cancelled
  ) {
    return;
  }

  // Annulation admin → libérer toutes les places futures
  if (targetStatus === SubscriptionStatus.cancelled) {
    await cancelFutureBookings(subscriptionId);
  }

  // Activation admin → auto-réserver les créneaux fixes si applicable
  if (targetStatus === SubscriptionStatus.active) {
    await prisma.subscription.update({
      where: { id: subscriptionId },
      data: { status: SubscriptionStatus.active, cancelAtPeriodEnd: false },
    });
    await autoBookSubscriptionSlots(subscriptionId);
    revalidatePath("/admin/abonnements");
    revalidatePath("/abonnement");
    return;
  }

  await prisma.subscription.update({
    where: { id: subscriptionId },
    data: { status: targetStatus as SubscriptionStatus },
  });

  revalidatePath("/admin/abonnements");
  revalidatePath("/abonnement");
}

function toText(value: FormDataEntryValue | null, fallback: string): string {
  const text = String(value ?? "").trim();
  return text || fallback;
}

function toItems(value: FormDataEntryValue | null, fallback: string[]): string[] {
  const text = String(value ?? "");
  const items = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  return items.length > 0 ? items : fallback;
}

const LANDING_BLOCK_FIELDS: Record<string, readonly (keyof LandingContent)[]> = {
  hero: [
    "heroTitle",
    "heroSubtitle",
    "heroIntro",
    "firstSessionOffer",
    "finalCtaButtonLabel",
    "heroImage1Url",
    "heroImage2Url",
  ],
  offerImages: [
    "collectiveOfferImageUrl",
    "individualOfferImageUrl",
    "presentielOfferImageUrl",
    "techWomenOfferImageUrl",
  ],
  techWomen: [
    "techWomenLabel",
    "techWomenTitle",
    "techWomenParagraphs",
    "techWomenCtaLabel",
  ],
  offers: ["formatTitle", "formatText"],
  why: ["whyTitle", "whyParagraphs"],
  benefits: ["practicalInfoTitle", "practicalInfoItems"],
  testimonials: ["socialProofTitle", "socialProofItems"],
  entreprises: [
    "entreprisesHeroTitle",
    "entreprisesHeroText",
    "entreprisesWhyTitle",
    "entreprisesWhyItems",
    "entreprisesHowTitle",
    "entreprisesHowItems",
    "entreprisesCtaLabel",
    "chairYogaImageUrl",
  ],
  ateliers: [
    "ateliersPageTitle",
    "ateliersPageIntro",
    "ateliersWorkshops",
    "ateliersAnnounceText",
    "ateliersSignupTitle",
    "ateliersSignupButtonLabel",
  ],
  reserver: [
    "reserverCollectiveWeekdays",
    "reserverTechWomenWeekdays",
    "reserverIndividualWeekdays",
    "reserverTechWomenMatch",
  ],
  teacherBio: ["teacherBioTitle", "teacherBioText", "teacherPhotoUrl"],
  cta: ["finalCtaTitle", "finalCtaText", "finalCtaButtonLabel"],
  footer: [
    "footerAddress",
    "footerPhone",
    "footerEmail",
    "facebookUrl",
    "instagramUrl",
    "tiktokUrl",
    "linkedinUrl",
  ],
  extraOffer: [
    "extraOfferTitle",
    "extraOfferDescription",
    "extraOfferPrice",
    "extraOfferButtonLabel",
    "extraOfferButtonUrl",
  ],
  legalCgv: ["cgvContent"],
  legalCgu: ["cguContent"],
  legalMentions: ["legalNoticeContent"],
  legalPrivacy: ["privacyContent"],
};

const LANDING_ARRAY_FIELDS = new Set<keyof LandingContent>([
  "whyParagraphs",
  "formatItems",
  "socialProofItems",
  "chairYogaItems",
  "practicalInfoItems",
  "techWomenParagraphs",
  "offerCollectiveMeta",
  "offerTechMeta",
  "offerIndividualMeta",
  "entreprisesWhyItems",
  "entreprisesHowItems",
  "homepageSectionOrder",
  "reserverCollectiveWeekdays",
  "reserverTechWomenWeekdays",
  "reserverIndividualWeekdays",
]);

const LANDING_IMAGE_FIELDS = new Set<keyof LandingContent>([
  "heroImage1Url",
  "heroImage2Url",
  "collectiveOfferImageUrl",
  "individualOfferImageUrl",
  "presentielOfferImageUrl",
  "techWomenOfferImageUrl",
  "chairYogaImageUrl",
  "teacherPhotoUrl",
]);

function textFromForm(
  formData: FormData,
  field: keyof LandingContent,
  current: string,
): string {
  if (!formData.has(field)) return current;
  const value = String(formData.get(field) ?? "").trim();
  if (LANDING_IMAGE_FIELDS.has(field)) {
    if (isCustomUploadedImage(value)) return value;
    if (isCustomUploadedImage(current) && isStockPlaceholderImage(value)) return current;
    if (!value && isCustomUploadedImage(current)) return current;
  }
  return value;
}

function itemsFromForm(
  formData: FormData,
  field: keyof LandingContent,
  current: string[],
): string[] {
  if (!formData.has(field)) return current;
  const text = String(formData.get(field) ?? "");
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function mergeLandingBlock(
  current: LandingContent,
  formData: FormData,
  fields: readonly (keyof LandingContent)[],
): LandingContent {
  const next = { ...current };
  for (const field of fields) {
    if (LANDING_ARRAY_FIELDS.has(field)) {
      const value = itemsFromForm(formData, field, current[field] as string[]);
      (next as Record<string, unknown>)[field] = value;
    } else {
      const value = textFromForm(formData, field, current[field] as string);
      (next as Record<string, unknown>)[field] = value;
    }
  }
  return next;
}

export type LandingBlockResult = { ok: true } | { ok: false; error: string };

export async function updateLandingBlock(formData: FormData): Promise<LandingBlockResult> {
  if (!(await isAdmin())) {
    return { ok: false, error: "Session expirée. Reconnectez-vous au backoffice." };
  }

  const blockId = String(formData.get("blockId") ?? "").trim();
  const fields = LANDING_BLOCK_FIELDS[blockId];
  if (!fields) {
    return { ok: false, error: "Bloc inconnu. Rechargez la page et réessayez." };
  }

  try {
    const current = await getLandingContent();
    const merged = mergeLandingBlock(current, formData, fields);
    if (blockId === "homepageLayout") {
      merged.homepageSectionOrder = resolveHomepageSectionOrder(merged.homepageSectionOrder);
    }
    const patch: Partial<LandingContent> = {};
    for (const field of fields) {
      if (!formData.has(field)) continue;
      (patch as Record<string, unknown>)[field] = merged[field];
    }
    const legalKind = String(formData.get("legalKind") ?? "").trim();
    if (legalKind && fields.length === 1) {
      const field = fields[0];
      const previous = String(current[field] ?? "");
      const next = String(patch[field] ?? previous);
      await saveLegalRevision(legalKind, previous, next);
      const copy = await getSiteCopy();
      const seoKey = String(formData.get("seoKey") ?? "").trim();
      const legalTitle = String(formData.get("legalTitle") ?? "").trim();
      if (seoKey) {
        copy.seo[seoKey] = {
          title: String(formData.get("seoTitle") ?? copy.seo[seoKey]?.title ?? "").trim() || copy.seo[seoKey]?.title || "",
          description:
            String(formData.get("seoDescription") ?? copy.seo[seoKey]?.description ?? "").trim() ||
            copy.seo[seoKey]?.description ||
            "",
        };
      }
      if (legalKind === "cgv" && legalTitle) copy.legal.cgvTitle = legalTitle;
      if (legalKind === "cgu" && legalTitle) copy.legal.cguTitle = legalTitle;
      if (legalKind === "mentions" && legalTitle) copy.legal.mentionsTitle = legalTitle;
      if (legalKind === "privacy" && legalTitle) copy.legal.privacyTitle = legalTitle;
      await saveSiteCopy(copy);
    }
    await updateLandingFields(patch);
    revalidatePublicAndAdmin();
    return { ok: true };
  } catch {
    return { ok: false, error: "Impossible d'enregistrer ce bloc. Vérifiez vos données et réessayez." };
  }
}

export async function updateSiteCopy(patch: {
  tarifs?: SiteCopy["tarifs"];
  seo?: Record<string, { title: string; description: string }>;
  nav?: SiteCopy["nav"];
  footer?: SiteCopy["footer"];
  pages?: Record<string, string>;
  alts?: Record<string, string>;
  legal?: Partial<SiteCopy["legal"]>;
}): Promise<LandingBlockResult> {
  if (!(await isAdmin())) {
    return { ok: false, error: "Session expirée. Reconnectez-vous au backoffice." };
  }
  try {
    const current = await getSiteCopy();
    const next = parseSiteCopy(
      JSON.stringify({
        ...current,
        ...patch,
        seo: { ...current.seo, ...(patch.seo ?? {}) },
        pages: { ...current.pages, ...(patch.pages ?? {}) },
        alts: { ...current.alts, ...(patch.alts ?? {}) },
        legal: { ...current.legal, ...(patch.legal ?? {}) },
        tarifs: patch.tarifs ?? current.tarifs,
        nav: patch.nav ?? current.nav,
        footer: patch.footer ?? current.footer,
      }),
    );
    await saveSiteCopy(next);
    revalidatePublicAndAdmin();
    return { ok: true };
  } catch {
    return { ok: false, error: "Impossible d'enregistrer. Réessayez dans un instant." };
  }
}

export async function restoreLegalRevision(id: string): Promise<LandingBlockResult> {
  if (!(await isAdmin())) {
    return { ok: false, error: "Session expirée. Reconnectez-vous au backoffice." };
  }
  try {
    const revision = await getLegalRevision(id);
    if (!revision) return { ok: false, error: "Version introuvable." };
    const fieldByKind: Record<string, keyof LandingContent> = {
      cgv: "cgvContent",
      cgu: "cguContent",
      mentions: "legalNoticeContent",
      privacy: "privacyContent",
    };
    const field = fieldByKind[revision.kind];
    if (!field) return { ok: false, error: "Version introuvable." };
    const current = await getLandingContent();
    await saveLegalRevision(revision.kind, String(current[field] ?? ""), revision.content);
    await updateLandingFields({ [field]: revision.content });
    revalidatePublicAndAdmin();
    return { ok: true };
  } catch {
    return { ok: false, error: "Impossible de rétablir cette version." };
  }
}

export async function updateLandingContent(formData: FormData) {
  if (!(await isAdmin())) {
    redirect("/admin");
  }

  const current = await getLandingContent();
  await updateLandingContentInDb({
    heroTitle: toText(formData.get("heroTitle"), defaultLandingContent.heroTitle),
    heroSubtitle: toText(formData.get("heroSubtitle"), defaultLandingContent.heroSubtitle),
    heroIntro: toText(formData.get("heroIntro"), defaultLandingContent.heroIntro),
    heroImage1Url: toText(formData.get("heroImage1Url"), defaultLandingContent.heroImage1Url),
    heroImage2Url: toText(formData.get("heroImage2Url"), defaultLandingContent.heroImage2Url),
    collectiveOfferImageUrl: toText(
      formData.get("collectiveOfferImageUrl"),
      defaultLandingContent.collectiveOfferImageUrl,
    ),
    individualOfferImageUrl: toText(
      formData.get("individualOfferImageUrl"),
      defaultLandingContent.individualOfferImageUrl,
    ),
    presentielOfferImageUrl: toText(
      formData.get("presentielOfferImageUrl"),
      defaultLandingContent.presentielOfferImageUrl,
    ),
    techWomenOfferImageUrl: toText(
      formData.get("techWomenOfferImageUrl"),
      defaultLandingContent.techWomenOfferImageUrl,
    ),
    whyTitle: toText(formData.get("whyTitle"), defaultLandingContent.whyTitle),
    whyParagraphs: toItems(formData.get("whyParagraphs"), defaultLandingContent.whyParagraphs),
    formatTitle: toText(formData.get("formatTitle"), defaultLandingContent.formatTitle),
    formatText: toText(formData.get("formatText"), defaultLandingContent.formatText),
    formatItems: toItems(formData.get("formatItems"), defaultLandingContent.formatItems),
    techWomenLabel: toText(formData.get("techWomenLabel"), defaultLandingContent.techWomenLabel),
    techWomenTitle: toText(formData.get("techWomenTitle"), defaultLandingContent.techWomenTitle),
    techWomenParagraphs: toItems(
      formData.get("techWomenParagraphs"),
      defaultLandingContent.techWomenParagraphs,
    ),
    techWomenCtaLabel: toText(
      formData.get("techWomenCtaLabel"),
      defaultLandingContent.techWomenCtaLabel,
    ),
    offerCollectiveLabel: toText(
      formData.get("offerCollectiveLabel"),
      defaultLandingContent.offerCollectiveLabel,
    ),
    offerCollectiveTitle: toText(
      formData.get("offerCollectiveTitle"),
      defaultLandingContent.offerCollectiveTitle,
    ),
    offerCollectiveDescription: formData.has("offerCollectiveDescription")
      ? String(formData.get("offerCollectiveDescription") ?? "").trim()
      : current.offerCollectiveDescription,
    offerCollectiveMeta: toItems(
      formData.get("offerCollectiveMeta"),
      defaultLandingContent.offerCollectiveMeta,
    ),
    offerTechLabel: toText(formData.get("offerTechLabel"), defaultLandingContent.offerTechLabel),
    offerTechTitle: toText(formData.get("offerTechTitle"), defaultLandingContent.offerTechTitle),
    offerTechDescription: formData.has("offerTechDescription")
      ? String(formData.get("offerTechDescription") ?? "").trim()
      : current.offerTechDescription,
    offerTechMeta: toItems(formData.get("offerTechMeta"), defaultLandingContent.offerTechMeta),
    offerIndividualLabel: toText(
      formData.get("offerIndividualLabel"),
      defaultLandingContent.offerIndividualLabel,
    ),
    offerIndividualTitle: toText(
      formData.get("offerIndividualTitle"),
      defaultLandingContent.offerIndividualTitle,
    ),
    offerIndividualDescription: formData.has("offerIndividualDescription")
      ? String(formData.get("offerIndividualDescription") ?? "").trim()
      : current.offerIndividualDescription,
    offerIndividualMeta: toItems(
      formData.get("offerIndividualMeta"),
      defaultLandingContent.offerIndividualMeta,
    ),
    specializationMessage: toText(
      formData.get("specializationMessage"),
      defaultLandingContent.specializationMessage,
    ),
    fatigueMessage: toText(formData.get("fatigueMessage"), defaultLandingContent.fatigueMessage),
    enterpriseMessage: toText(
      formData.get("enterpriseMessage"),
      defaultLandingContent.enterpriseMessage,
    ),
    outdoorMessage: toText(formData.get("outdoorMessage"), defaultLandingContent.outdoorMessage),
    firstSessionOffer: toText(
      formData.get("firstSessionOffer"),
      defaultLandingContent.firstSessionOffer,
    ),
    socialProofTitle: toText(
      formData.get("socialProofTitle"),
      defaultLandingContent.socialProofTitle,
    ),
    socialProofItems: toItems(
      formData.get("socialProofItems"),
      defaultLandingContent.socialProofItems,
    ),
    chairYogaTitle: toText(formData.get("chairYogaTitle"), defaultLandingContent.chairYogaTitle),
    chairYogaText: toText(formData.get("chairYogaText"), defaultLandingContent.chairYogaText),
    chairYogaItems: toItems(formData.get("chairYogaItems"), defaultLandingContent.chairYogaItems),
    chairYogaImageUrl: toText(
      formData.get("chairYogaImageUrl"),
      defaultLandingContent.chairYogaImageUrl,
    ),
    entreprisesHeroTitle: toText(
      formData.get("entreprisesHeroTitle"),
      defaultLandingContent.entreprisesHeroTitle,
    ),
    entreprisesHeroText: toText(
      formData.get("entreprisesHeroText"),
      defaultLandingContent.entreprisesHeroText,
    ),
    entreprisesWhyTitle: toText(
      formData.get("entreprisesWhyTitle"),
      defaultLandingContent.entreprisesWhyTitle,
    ),
    entreprisesWhyItems: toItems(
      formData.get("entreprisesWhyItems"),
      defaultLandingContent.entreprisesWhyItems,
    ),
    entreprisesHowTitle: toText(
      formData.get("entreprisesHowTitle"),
      defaultLandingContent.entreprisesHowTitle,
    ),
    entreprisesHowItems: toItems(
      formData.get("entreprisesHowItems"),
      defaultLandingContent.entreprisesHowItems,
    ),
    entreprisesCtaLabel: toText(
      formData.get("entreprisesCtaLabel"),
      defaultLandingContent.entreprisesCtaLabel,
    ),
    ateliersPageTitle: toText(
      formData.get("ateliersPageTitle"),
      defaultLandingContent.ateliersPageTitle,
    ),
    ateliersPageIntro: toText(
      formData.get("ateliersPageIntro"),
      defaultLandingContent.ateliersPageIntro,
    ),
    ateliersWorkshops: toText(
      formData.get("ateliersWorkshops"),
      defaultLandingContent.ateliersWorkshops,
    ),
    ateliersAnnounceText: toText(
      formData.get("ateliersAnnounceText"),
      defaultLandingContent.ateliersAnnounceText,
    ),
    ateliersSignupTitle: toText(
      formData.get("ateliersSignupTitle"),
      defaultLandingContent.ateliersSignupTitle,
    ),
    ateliersSignupButtonLabel: toText(
      formData.get("ateliersSignupButtonLabel"),
      defaultLandingContent.ateliersSignupButtonLabel,
    ),
    ateliersBlogTitle: toText(
      formData.get("ateliersBlogTitle"),
      defaultLandingContent.ateliersBlogTitle,
    ),
    ateliersBlogIntro: toText(
      formData.get("ateliersBlogIntro"),
      defaultLandingContent.ateliersBlogIntro,
    ),
    homepageSectionOrder: resolveHomepageSectionOrder(
      toItems(formData.get("homepageSectionOrder"), defaultLandingContent.homepageSectionOrder),
    ),
    reserverCollectiveWeekdays: toItems(formData.get("reserverCollectiveWeekdays"), []),
    reserverTechWomenWeekdays: toItems(formData.get("reserverTechWomenWeekdays"), []),
    reserverIndividualWeekdays: toItems(formData.get("reserverIndividualWeekdays"), []),
    reserverTechWomenMatch: toText(
      formData.get("reserverTechWomenMatch"),
      defaultLandingContent.reserverTechWomenMatch,
    ),
    teacherBioTitle: toText(formData.get("teacherBioTitle"), defaultLandingContent.teacherBioTitle),
    teacherBioText: toText(formData.get("teacherBioText"), defaultLandingContent.teacherBioText),
    teacherPhotoUrl: toText(formData.get("teacherPhotoUrl"), ""),
    practicalInfoTitle: toText(
      formData.get("practicalInfoTitle"),
      defaultLandingContent.practicalInfoTitle,
    ),
    practicalInfoItems: toItems(
      formData.get("practicalInfoItems"),
      defaultLandingContent.practicalInfoItems,
    ),
    finalCtaTitle: toText(formData.get("finalCtaTitle"), defaultLandingContent.finalCtaTitle),
    finalCtaText: toText(formData.get("finalCtaText"), defaultLandingContent.finalCtaText),
    finalCtaButtonLabel: toText(
      formData.get("finalCtaButtonLabel"),
      defaultLandingContent.finalCtaButtonLabel,
    ),
    footerAddress: toText(formData.get("footerAddress"), defaultLandingContent.footerAddress),
    footerPhone: toText(formData.get("footerPhone"), defaultLandingContent.footerPhone),
    footerEmail: toText(formData.get("footerEmail"), defaultLandingContent.footerEmail),
    facebookUrl: toText(formData.get("facebookUrl"), defaultLandingContent.facebookUrl),
    instagramUrl: toText(formData.get("instagramUrl"), defaultLandingContent.instagramUrl),
    tiktokUrl: toText(formData.get("tiktokUrl"), defaultLandingContent.tiktokUrl),
    linkedinUrl: toText(formData.get("linkedinUrl"), defaultLandingContent.linkedinUrl),
    cgvContent: toText(formData.get("cgvContent"), defaultLandingContent.cgvContent),
    cguContent: toText(formData.get("cguContent"), defaultLandingContent.cguContent),
    legalNoticeContent: toText(
      formData.get("legalNoticeContent"),
      defaultLandingContent.legalNoticeContent,
    ),
    privacyContent: toText(formData.get("privacyContent"), defaultLandingContent.privacyContent),
    offerCollectiveSchedule: toText(
      formData.get("offerCollectiveSchedule"),
      defaultLandingContent.offerCollectiveSchedule,
    ),
    offerTechSchedule: toText(
      formData.get("offerTechSchedule"),
      defaultLandingContent.offerTechSchedule,
    ),
    offerIndividualSchedule: toText(
      formData.get("offerIndividualSchedule"),
      defaultLandingContent.offerIndividualSchedule,
    ),
    offerCollectiveCredits: toText(
      formData.get("offerCollectiveCredits"),
      current.offerCollectiveCredits,
    ),
    offerTechCredits: toText(formData.get("offerTechCredits"), current.offerTechCredits),
    offerIndividualCredits: toText(
      formData.get("offerIndividualCredits"),
      current.offerIndividualCredits,
    ),
    extraOfferTitle: toText(formData.get("extraOfferTitle"), ""),
    extraOfferDescription: toText(formData.get("extraOfferDescription"), ""),
    extraOfferPrice: toText(formData.get("extraOfferPrice"), ""),
    extraOfferButtonLabel: toText(formData.get("extraOfferButtonLabel"), ""),
    extraOfferButtonUrl: toText(formData.get("extraOfferButtonUrl"), ""),
    siteCopyJson: current.siteCopyJson,
  });

  revalidatePublicAndAdmin();
}

export async function sendContactMessage(formData: FormData) {
  const fullName = String(formData.get("fullName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  const website = String(formData.get("website") ?? "").trim();
  const startedAtRaw = String(formData.get("startedAt") ?? "").trim();

  if (website) {
    redirect("/contact?contact=ok#contact-form");
  }

  const startedAt = Number(startedAtRaw);
  const elapsedMs = Number.isFinite(startedAt) ? Date.now() - startedAt : 0;
  if (elapsedMs > 0 && elapsedMs < 1500) {
    redirect("/contact?contact=error#contact-form");
  }

  if (!fullName || !email || !message) {
    redirect("/contact?contact=error#contact-form");
  }

  try {
    await sendContactEmail({ fullName, email, message });
  } catch {
    redirect("/contact?contact=error#contact-form");
  }

  redirect("/contact?contact=ok#contact-form");
}

export async function notifyAtelierInterest(formData: FormData) {
  const firstName = String(formData.get("firstName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const website = String(formData.get("website") ?? "").trim();

  if (website) {
    redirect("/ateliers?signup=ok#atelier-signup");
  }

  if (!firstName || !email) {
    redirect("/ateliers?signup=error#atelier-signup");
  }

  try {
    await sendContactEmail({
      fullName: firstName,
      email,
      message:
        "Inscription à la liste d'attente des prochains ateliers YogaOps (prénom + email).",
    });
  } catch {
    redirect("/ateliers?signup=error#atelier-signup");
  }

  redirect("/ateliers?signup=ok#atelier-signup");
}

export type BlogPostResult = { ok: true } | { ok: false; error: string };

function revalidateBlogSlug(slug: string | null | undefined) {
  if (!slug) return;
  revalidatePath(`/blog/${slug}`);
}

export async function createBlogPost(formData: FormData): Promise<BlogPostResult> {
  if (!(await isAdmin())) {
    return { ok: false, error: "Session expirée. Reconnectez-vous au backoffice." };
  }
  const title = String(formData.get("title") ?? "").trim();
  const excerpt = String(formData.get("excerpt") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  const coverImage = String(formData.get("coverImage") ?? "").trim();
  const isPublished = String(formData.get("isPublished") ?? "1") === "1";
  if (!title || !excerpt || !content) {
    return { ok: false, error: "Titre, resume et contenu sont obligatoires." };
  }

  try {
    const slug = await createBlogPostInDb({ title, excerpt, content, coverImage, isPublished });
    revalidatePublicAndAdmin();
    revalidateBlogSlug(slug);
    return { ok: true };
  } catch {
    return { ok: false, error: "Impossible de créer l'article. Réessayez." };
  }
}

export async function updateBlogPost(formData: FormData): Promise<BlogPostResult> {
  if (!(await isAdmin())) {
    return { ok: false, error: "Session expirée. Reconnectez-vous au backoffice." };
  }
  const id = Number(formData.get("id") ?? 0);
  const title = String(formData.get("title") ?? "").trim();
  const excerpt = String(formData.get("excerpt") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  const coverImage = String(formData.get("coverImage") ?? "").trim();
  const isPublished = String(formData.get("isPublished") ?? "1") === "1";
  if (!id || !title || !excerpt || !content) {
    return { ok: false, error: "Titre, resume et contenu sont obligatoires." };
  }

  try {
    const slug = await updateBlogPostInDb({ id, title, excerpt, content, coverImage, isPublished });
    revalidatePublicAndAdmin();
    revalidateBlogSlug(slug);
    return { ok: true };
  } catch {
    return { ok: false, error: "Impossible de mettre à jour l'article. Réessayez." };
  }
}

export async function deleteBlogPost(id: number): Promise<BlogPostResult> {
  if (!(await isAdmin())) {
    return { ok: false, error: "Session expirée. Reconnectez-vous au backoffice." };
  }
  if (!id) {
    return { ok: false, error: "Article introuvable." };
  }

  try {
    const rows = (await prisma.$queryRawUnsafe<{ slug: string }[]>(
      "SELECT slug FROM BlogPost WHERE id = ? LIMIT 1",
      id,
    )) as { slug: string }[];
    const slug = rows?.[0]?.slug;
    await deleteBlogPostInDb(id);
    revalidatePublicAndAdmin();
    revalidateBlogSlug(slug);
    return { ok: true };
  } catch {
    return { ok: false, error: "Impossible de supprimer l'article." };
  }
}
