import React, { useState, useEffect } from 'react';
import supabase from "../../../supabase-client";

const SUBSCRIPTION_PLANS = [
  {
    id: 'monthly',
    name: 'Monthly Plan',
    lookupKey: 'journey_premium_monthly', // must match the lookup key in Stripe
    priceLabel: '£4.99 / month',
    description: 'Billed monthly. Cancel anytime.',
  },
  {
    id: 'yearly',
    name: 'Yearly Plan',
    lookupKey: 'journey_premium_yearly', // must match the lookup key in Stripe
    priceLabel: '£39.99 / year',
    description: 'Billed annually. Save over 4 months.',
  },
];

export default function SubscriptionSettings({ user }) {
  const [tier, setTier] = useState('free');
  const [processingPlanId, setProcessingPlanId] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!user) return;

    async function fetchTier() {
      const { data, error } = await supabase
        .from('profiles')
        .select('user_tier')
        .eq('id', user.id)
        .single();

      if (error) {
        console.error('Error fetching tier:', error);
        return;
      }
      setTier(data.user_tier);
    }

    fetchTier();
  }, [user]);

  async function handlePlanCheckout(plan) {
    setProcessingPlanId(plan.id);
    setErrorMessage('');

    try {
      const { data, error } = await supabase.functions.invoke('create-checkout-session', {
        body: { priceLookupKey: plan.lookupKey },
      });

      if (error || !data?.url) {
        console.error('Checkout session error:', error);
        setErrorMessage('Something went wrong starting checkout. Please try again.');
        setProcessingPlanId(null);
        return;
      }

      window.location.href = data.url;
    } catch (err) {
      console.error('Unexpected checkout error:', err);
      setErrorMessage('Something went wrong starting checkout. Please try again.');
      setProcessingPlanId(null);
    }
  }

  const tierLabel = tier.charAt(0).toUpperCase() + tier.slice(1);

  async function handleManageSubscription() {
  const { data, error } = await supabase.functions.invoke("create-portal-session");
  if (error || !data?.url) {
    console.error("Portal error:", error);
    setErrorMessage("Couldn't open subscription settings. Please try again.");
    return;
  }
  window.location.href = data.url;
}

  return (
    <li className="subscription-settings">
      <div className="subscription-status">
        <h2 className="subscription-status__title">Subscription</h2>
        <p className="subscription-status__detail">
          Your plan: <strong>{tierLabel}</strong>{tier === "premium" && ( 
          <button className='master-clear-btn'
           onClick={() => handleManageSubscription()}>Edit Subscription</button>)}
        </p>
      </div>

      {tier === 'free' && (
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
                  {isProcessing ? 'Redirecting...' : `Choose ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {errorMessage && (
        <p className="subscription-error" role="alert">{errorMessage}</p>
      )}
    </li>
  );
}