import React, { useState, useEffect } from "react";
import supabase from "../../../supabase-client";

const SUBSCRIPTION_PLANS = [
  {
    id: "monthly",
    name: "Monthly Plan",
    lookupKey: "journey_premium_monthly",
    priceLabel: "£4.99 / month",
    description: "Billed monthly. Cancel anytime.",
  },
  {
    id: "yearly",
    name: "Yearly Plan",
    lookupKey: "journey_premium_yearly",
    priceLabel: "£39.99 / year",
    description: "Billed annually. Save over 4 months.",
  },
];

export default function SubscriptionSettings({ user, billingMessage }) {
  const [tier, setTier] = useState("free");
  const [billingInterval, setBillingInterval] = useState(null);
  const [hasUsedCoolingOffRefund, setHasUsedCoolingOffRefund] = useState(false);
  const [processingPlanId, setProcessingPlanId] = useState(null);
  const [isOpeningPortal, setIsOpeningPortal] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [status, setStatus] = useState(null);
  const [cancelAt, setCancelAt] = useState(null);

  useEffect(() => {
    if (!user) return;

    async function fetchTier() {
      const { data, error } = await supabase
        .from("profiles")
        .select(
          "user_tier, billing_interval, subscription_status, cancel_at, has_used_cooling_off_refund",
        )
        .eq("id", user.id)
        .single();

      if (error) {
        console.error("Error fetching tier:", error);
        return;
      }
      setTier(data.user_tier);
      setBillingInterval(data.billing_interval);
      setStatus(data.subscription_status);
      setCancelAt(data.cancel_at);
      setHasUsedCoolingOffRefund(!!data.has_used_cooling_off_refund);
    }

    fetchTier();

    const channel = supabase
      .channel(`sub-settings-${user.id}-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "profiles",
          filter: `id=eq.${user.id}`,
        },
        (payload) => {
          setTier(payload.new.user_tier);
          setBillingInterval(payload.new.billing_interval);
          setStatus(payload.new.subscription_status);
          setCancelAt(payload.new.cancel_at);
          setHasUsedCoolingOffRefund(!!payload.new.has_used_cooling_off_refund);
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  async function handlePlanCheckout(plan) {
    setProcessingPlanId(plan.id);
    setErrorMessage("");

    try {
      const { data, error } = await supabase.functions.invoke(
        "create-checkout-session",
        {
          body: { priceLookupKey: plan.lookupKey },
        },
      );

      if (error || !data?.url) {
        console.error("Checkout session error:", error);
        setErrorMessage(
          "Something went wrong starting checkout. Please try again.",
        );
        setProcessingPlanId(null);
        return;
      }

      window.location.href = data.url;
    } catch (err) {
      console.error("Unexpected checkout error:", err);
      setErrorMessage(
        "Something went wrong starting checkout. Please try again.",
      );
      setProcessingPlanId(null);
    }
  }

  const intervalLabel =
    billingInterval === "year"
      ? " (Yearly)"
      : billingInterval === "month"
        ? " (Monthly)"
        : "";

  const tierLabel =
    tier.charAt(0).toUpperCase() +
    tier.slice(1) +
    (tier === "premium" ? intervalLabel : "");

  async function handleManageSubscription() {
    setIsOpeningPortal(true);
    setErrorMessage("");

    const { data, error } = await supabase.functions.invoke(
      "create-portal-session",
    );
    if (error || !data?.url) {
      console.error("Portal error:", error);
      setErrorMessage("Couldn't open subscription settings. Please try again.");
      setIsOpeningPortal(false);
      return;
    }
    window.location.href = data.url;
  }

  return (
    <li className="subscription-settings" id="subscription">
      <div className="subscription-status">
        <h2 className="subscription-status__title">Subscription</h2>
        {billingMessage && (
          <p className="reset-notice" role="status">
            {billingMessage}
          </p>
        )}

        <p className="subscription-status__detail">
          Your plan: <strong>{tierLabel}</strong>
        </p>

        {tier === "premium" && status === "past_due" && (
          <p className="auth-error-banner" role="alert">
            Your latest renewal payment failed. Please update your payment
            method in Edit Subscription to keep Premium access.
          </p>
        )}

        {tier === "premium" && cancelAt && (
          <p className="subscription-status__detail">
            Cancelled. Premium until{" "}
            {new Date(cancelAt).toLocaleDateString("en-GB")}
          </p>
        )}

        {tier === "free" && status === "canceled" && (
          <p className="subscription-status__detail">
            Your subscription has been cancelled. You can resubscribe anytime
            below.
          </p>
        )}

        {tier === "free" && hasUsedCoolingOffRefund && (
          <p className="subscription-status__detail">
            Note: Your account has already used its one-time 14-day cooling-off
            refund. Future subscriptions can still be cancelled anytime before
            renewal.
          </p>
        )}

        {tier === "premium" && (
          <button
            type="button"
            className="master-clear-btn"
            disabled={isOpeningPortal}
            onClick={handleManageSubscription}
          >
            {isOpeningPortal ? "Opening..." : "Edit Subscription"}
          </button>
        )}
      </div>

      {tier === "free" && (
        <div className="subscription-plans">
          {SUBSCRIPTION_PLANS.map((plan) => {
            const isProcessing = processingPlanId === plan.id;

            return (
              <div key={plan.id} className="plan-card">
                <div className="plan-card__info">
                  <h3 className="plan-card__name">{plan.name}</h3>
                  <p className="plan-card__price">{plan.priceLabel}</p>
                  <p className="plan-card__description">{plan.description}</p>
                </div>

                <button
                  type="button"
                  className="plan-card__submit-btn"
                  disabled={processingPlanId !== null}
                  onClick={() => handlePlanCheckout(plan)}
                >
                  {isProcessing ? "Redirecting..." : `Choose ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {errorMessage && (
        <p className="subscription-error" role="alert">
          {errorMessage}
        </p>
      )}
    </li>
  );
}
