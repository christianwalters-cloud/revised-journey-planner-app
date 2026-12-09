import { createClient } from "npm:@supabase/supabase-js@2";
import Stripe from "npm:stripe@18";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!);
const cryptoProvider = Stripe.createSubtleCryptoProvider();

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

Deno.serve(async (req) => {
  const signature = req.headers.get("Stripe-Signature");
  const body = await req.text();

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      body,
      signature!,
      Deno.env.get("STRIPE_WEBHOOK_SECRET")!,
      undefined,
      cryptoProvider,
    );
  } catch (err) {
    console.error("Signature check failed:", (err as Error).message);
    return new Response("Invalid signature", { status: 400 });
  }

  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      const isPendingCancel =
        subscription.cancel_at_period_end || subscription.cancel_at !== null;

      if (event.type === "customer.subscription.updated" && isPendingCancel) {
        try {
          const latestInvoiceId =
            typeof subscription.latest_invoice === "string"
              ? subscription.latest_invoice
              : subscription.latest_invoice?.id;

          if (latestInvoiceId) {
            const invoice = await stripe.invoices.retrieve(latestInvoiceId);
            const chargeId =
              typeof invoice.charge === "string"
                ? invoice.charge
                : invoice.charge?.id;

            if (chargeId) {
              const charge = await stripe.charges.retrieve(chargeId);
              const fourteenDays = 14 * 24 * 60 * 60;
              const now = Math.floor(Date.now() / 1000);

              if (
                charge.paid &&
                !charge.refunded &&
                now - charge.created <= fourteenDays
              ) {
                try {
                  await stripe.refunds.create(
                    { charge: charge.id },
                    { idempotencyKey: `refund-${charge.id}` },
                  );
                } catch (err) {
                  const code = (err as Stripe.errors.StripeError).code;
                  if (code !== "charge_already_refunded") throw err;
                }

                try {
                  await stripe.subscriptions.cancel(subscription.id, {
                    cancellation_details: {
                      comment: "Cancelled within 14-day refund window",
                    },
                  });
                } catch (err) {
                  const code = (err as Stripe.errors.StripeError).code;
                  if (code !== "resource_missing") throw err;
                }

                break;
              }
            }
          }
        } catch (err) {
          console.error("Refund failed:", err);
          break;
        }
      }

      const latest = await stripe.subscriptions.retrieve(subscription.id);
      const isActive =
        latest.status === "active" ||
        latest.status === "trialing" ||
        latest.status === "past_due";

      const interval = latest.items.data[0]?.price?.recurring?.interval ?? null;

      const endsAt =
        latest.cancel_at ??
        (latest.cancel_at_period_end
          ? latest.items.data[0].current_period_end
          : null);

      const { error } = await supabase
        .from("profiles")
        .update({
          user_tier: isActive ? "premium" : "free",
          billing_interval: isActive ? interval : null,
          subscription_status: latest.status,
          cancel_at: endsAt ? new Date(endsAt * 1000).toISOString() : null,
        })
        .eq("stripe_customer_id", subscription.customer as string)
        .neq("user_tier", "lifetime");

      if (error) {
        console.error("Profile update failed:", error);
        return new Response("Database error", { status: 500 });
      }
      break;
    }
  }

  return new Response(JSON.stringify({ received: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});
