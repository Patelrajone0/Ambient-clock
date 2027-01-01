import React, { useState } from 'react';
import { useAmbient } from '../../context/AmbientContext';
import { PlanId, usePlayBilling } from '../../hooks/usePlayBilling';
import { usePWAInstall } from '../../hooks/usePWAInstall';

const DEFAULT_PRICES: Record<PlanId, string> = {
  '3m': '₹150',
  '6m': '₹250',
  '1y': '₹450',
};

const DEFAULT_MONTHLY: Record<PlanId, string> = {
  '3m': '₹50 / month',
  '6m': '₹41.6 / month',
  '1y': '₹37.5 / month',
};

const BILLING_CYCLE: Record<PlanId, string> = {
  '3m': 'Billed every 3 months',
  '6m': 'Billed every 6 months',
  '1y': 'Billed yearly',
};

export const PremiumModal: React.FC = () => {
  const { activeModal, closeModal, activateSubscription } = useAmbient();
  const { isTWA } = usePWAInstall();
  const { isAvailable, isLoading, isPurchasing, prices, error, setError, purchasePlan, restorePurchases } =
    usePlayBilling();
  const [selectedPlan, setSelectedPlan] = useState<PlanId>('1y');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  if (activeModal !== 'premium') return null;

  const handleSubscribe = async () => {
    setStatusMessage(null);
    const result = await purchasePlan(selectedPlan);
    if (result.ok) {
      activateSubscription(selectedPlan);
      setStatusMessage('Ambient Premium is now unlocked on your account.');
      setTimeout(() => {
        setStatusMessage(null);
        closeModal();
      }, 1400);
    }
  };

  const handleRestore = async () => {
    setStatusMessage(null);
    const plan = await restorePurchases();
    if (plan) {
      activateSubscription(plan);
      setStatusMessage('Active Google Play subscription restored.');
      setTimeout(() => {
        setStatusMessage(null);
        closeModal();
      }, 1400);
    }
  };

  const displayPrice = (plan: PlanId) => prices[plan] ?? DEFAULT_PRICES[plan];
  const showFallbackMonthly = (plan: PlanId) => !prices[plan];

  return (
    <div
      className="modal-overlay active"
      id="premium-modal-overlay"
      onClick={e => {
        if (e.target === e.currentTarget && !isPurchasing) closeModal();
      }}
    >
      <div className="settings-modal" style={{ maxWidth: '580px', textAlign: 'center' }}>
        <div className="modal-header">
          <h2 className="modal-title" style={{ margin: '0 auto', color: '#f59e0b' }}>
            <span>✨</span> Ambient Premium
          </h2>
          <button
            className="close-btn"
            onClick={closeModal}
            disabled={isPurchasing}
            aria-label="Close Upgrade Modal"
          >
            ✕
          </button>
        </div>

        <div className="modal-body" style={{ padding: '1.75rem 2rem' }}>
          <p style={{ fontSize: '0.95rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
            Unlock all premium themes (Sakura Drift, Sunset Glow, Zen Forest Mist, Nebula Dust, Bamboo Grove, Lavender Dream, Cozy Ember, Moonlight Cloud, Ocean Breeze), subscriber serif fonts, and ambient soundscapes.
          </p>

          {/* Pricing Grid */}
          <div className="pricing-grid" id="pricing-grid">
            {(['3m', '6m', '1y'] as PlanId[]).map(plan => {
              const label = plan === '3m' ? '3 Months' : plan === '6m' ? '6 Months' : '1 Year';
              return (
                <div
                  key={plan}
                  className={`pricing-card ${selectedPlan === plan ? 'selected' : ''}`}
                  onClick={() => {
                    setError(null);
                    setSelectedPlan(plan);
                  }}
                >
                  {plan === '1y' && <span className="pricing-discount-badge">BEST VALUE</span>}
                  <span className="pricing-duration">{label}</span>
                  <div className="pricing-price">{displayPrice(plan)}</div>
                  <span className="pricing-period">
                    {showFallbackMonthly(plan) ? DEFAULT_MONTHLY[plan] : BILLING_CYCLE[plan]}
                  </span>
                </div>
              );
            })}
          </div>

          {statusMessage && (
            <div style={{ marginBottom: '0.9rem', fontSize: '0.88rem', color: '#34d399' }}>
              {statusMessage}
            </div>
          )}

          {error && (
            <div style={{ marginBottom: '0.9rem', fontSize: '0.86rem', color: '#f87171' }}>
              {error}
            </div>
          )}

          {isLoading ? (
            <div style={{ padding: '0.75rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              Checking Google Play Billing...
            </div>
          ) : isAvailable ? (
            <>
              <button
                className="action-btn"
                id="activate-subscription-btn"
                onClick={handleSubscribe}
                disabled={isPurchasing}
                style={{
                  width: '100%',
                  background: 'linear-gradient(135deg, #f59e0b, #ec4899)',
                  border: 'none',
                  padding: '0.9rem',
                  fontSize: '1rem',
                  opacity: isPurchasing ? 0.7 : 1,
                }}
              >
                {isPurchasing ? 'Opening Google Play...' : 'Continue with Google Play'}
              </button>

              <button
                type="button"
                onClick={handleRestore}
                disabled={isPurchasing}
                style={{
                  marginTop: '0.75rem',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-muted)',
                  fontSize: '0.85rem',
                  textDecoration: 'underline',
                  cursor: 'pointer',
                }}
              >
                Restore existing purchase
              </button>
            </>
          ) : (
            <div
              style={{
                padding: '0.9rem 1rem',
                borderRadius: '10px',
                border: '1px solid var(--glass-border)',
                background: 'rgba(255, 255, 255, 0.04)',
                fontSize: '0.88rem',
                color: 'var(--text-muted)',
                lineHeight: '1.5',
              }}
            >
              Subscriptions are processed securely via Google Play inside the <strong>Ambient Clock</strong> Android app.
            </div>
          )}

          <div style={{ marginTop: '0.9rem', fontSize: '0.75rem', color: 'var(--text-dim)', lineHeight: '1.45' }}>
            Subscriptions renew automatically at the selected price and billing period unless cancelled at least 24 hours before renewal in Google Play → Payments &amp; subscriptions.{' '}
            <a
              href="./privacy.html"
              target={isTWA ? undefined : '_blank'}
              rel={isTWA ? undefined : 'noopener noreferrer'}
              style={{ color: 'var(--text-muted)', textDecoration: 'underline' }}
            >
              Privacy Policy
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
