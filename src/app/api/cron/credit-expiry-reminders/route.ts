import { sendDueCreditExpiryReminders } from "@/lib/credit-expiry-reminders";

/**
 * Appelé une fois par jour par une tâche planifiée (cron du serveur ou Vercel Cron) :
 *   curl -H "Authorization: Bearer $CRON_SECRET" https://yogaops.fr/api/cron/credit-expiry-reminders
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const result = await sendDueCreditExpiryReminders();
  return Response.json(result);
}
