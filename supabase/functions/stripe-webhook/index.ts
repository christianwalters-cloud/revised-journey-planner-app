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

      // Handle 14-day cooling-off period refund (First cancellation only)
      if (event.type === "customer.subscription.updated" && isPendingCancel) {
        try {
          const { data: profile } = await supabase
            .from("profiles")
            .select("has_used_cooling_off_refund")
            .eq("stripe_customer_id", subscription.customer as string)
            .maybeSingle();

          if (profile && !profile.has_used_cooling_off_refund) {
            const latestInvoiceId =
              typeof subscription.latest_invoice === "string"
                ? subscription.latest_invoice
                : subscription.latest_invoice?.id;

            const charges = await stripe.charges.list({
              customer: subscription.customer as string,
              limit: 5,
            });

            const charge =
              charges.data.find(
                (c) => c.paid && (!latestInvoiceId || c.invoice === latestInvoiceId),
              ) ?? charges.data.find((c) => c.paid);

            const fourteenDays = 14 * 24 * 60 * 60;
            let now = Math.floor(Date.now() / 1000);
            const customer = await stripe.customers.retrieve(subscription.customer as string);
            if (!customer.deleted && customer.test_clock) {
              const clockId =
                typeof customer.test_clock === "string" ? customer.test_clock : customer.test_clock.id;
              const clock = await stripe.testHelpers.testClocks.retrieve(clockId);
              now = clock.frozen_time;
            }

            if (
              charge &&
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

              await supabase
                .from("profiles")
                .update({ has_used_cooling_off_refund: true })
                .eq("stripe_customer_id", subscription.customer as string);
                try {
                  await stripe.subscriptions.cancel(subscription.id);
                } catch (err) {
                  const code = (err as Stripe.errors.StripeError).code;
                  if (code !== "resource_missing") throw err;
                }

              break; // Stop here for the cooling-off drop-to-free flow
            }
          }
        } catch (err) {
          console.error("Refund check failed:", err);
        }
      }

      // Fetch the latest state to accurately determine access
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
      
      // pending cancels stay active until period ends
     const shouldHaveAccess = isActive;

      const { error } = await supabase
        .from("profiles")
        .update({
          user_tier: shouldHaveAccess ? "premium" : "free",
          billing_interval: shouldHaveAccess ? interval : null,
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
