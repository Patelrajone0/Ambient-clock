import { useState, useEffect, useCallback, useRef } from 'react';

export type PlanId = '3m' | '6m' | '1y';

export const PLAY_BILLING_METHOD = 'https://play.google.com/billing';

export const PLAY_SKUS: Record<PlanId, string> = {
  '3m': 'ambient_premium_3m',
  '6m': 'ambient_premium_6m',
  '1y': 'ambient_premium_1y',
};

export const SKU_TO_PLAN: Record<string, PlanId> = {
  ambient_premium_3m: '3m',
  ambient_premium_6m: '6m',
  ambient_premium_1y: '1y',
};

interface DigitalGoodsPrice {
  currency: string;
  value: string;
}

interface DigitalGoodsItemDetails {
  itemId: string;
  title: string;
  description?: string;
  price: DigitalGoodsPrice;
}

interface DigitalGoodsPurchaseDetails {
  itemId: string;
  purchaseToken: string;
}

interface DigitalGoodsService {
  getDetails(itemIds: string[]): Promise<DigitalGoodsItemDetails[]>;
  listPurchases(): Promise<DigitalGoodsPurchaseDetails[]>;
}

declare global {
  interface Window {
    getDigitalGoodsService?: (serviceProvider: string) => Promise<DigitalGoodsService>;
  }
}

function formatPrice(price: DigitalGoodsPrice): string {
  const num = Number(price.value);
  if (!Number.isFinite(num)) return `${price.currency} ${price.value}`;
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: price.currency,
    }).format(num);
  } catch {
    return `${price.currency} ${price.value}`;
  }
}

const VERIFY_URL: string | undefined = import.meta.env.VITE_BILLING_VERIFY_URL;

export async function getPlayBillingService(): Promise<DigitalGoodsService | null> {
  if (typeof window === 'undefined' || typeof window.getDigitalGoodsService !== 'function') {
    return null;
  }
  try {
    return await window.getDigitalGoodsService(PLAY_BILLING_METHOD);
  } catch {
    return null;
  }
}

export async function fetchActivePlayPlan(): Promise<{ supported: boolean; plan: PlanId | null }> {
  const service = await getPlayBillingService();
  if (!service) return { supported: false, plan: null };

  try {
    const purchases = await service.listPurchases();
    for (const p of purchases) {
      const plan = SKU_TO_PLAN[p.itemId];
      if (plan) {
        return { supported: true, plan };
      }
    }
    return { supported: true, plan: null };
  } catch (err) {
    console.warn('[PlayBilling] listPurchases failed:', err);
    return { supported: false, plan: null };
  }
}

export function usePlayBilling() {
  const [isAvailable, setIsAvailable] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [prices, setPrices] = useState<Partial<Record<PlanId, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const serviceRef = useRef<DigitalGoodsService | null>(null);
  const rawPricesRef = useRef<Partial<Record<PlanId, DigitalGoodsPrice>>>({});

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const service = await getPlayBillingService();
      if (cancelled) return;
      if (!service) {
        setIsAvailable(false);
        setIsLoading(false);
        return;
      }

      serviceRef.current = service;
      setIsAvailable(true);

      try {
        const details = await service.getDetails(Object.values(PLAY_SKUS));
        if (cancelled) return;
        const localized: Partial<Record<PlanId, string>> = {};
        const raw: Partial<Record<PlanId, DigitalGoodsPrice>> = {};
        for (const item of details) {
          const plan = SKU_TO_PLAN[item.itemId];
          if (plan) {
            localized[plan] = formatPrice(item.price);
            raw[plan] = item.price;
          }
        }
        rawPricesRef.current = raw;
        setPrices(localized);
      } catch (err) {
        console.warn('[PlayBilling] getDetails failed:', err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const purchasePlan = useCallback(
    async (plan: PlanId): Promise<{ ok: boolean; purchaseToken?: string; error?: string }> => {
      setError(null);
      if (!isAvailable || !('PaymentRequest' in window)) {
        const msg = 'Google Play Billing is only available in the Ambient Clock Android app.';
        setError(msg);
        return { ok: false, error: msg };
      }

      const sku = PLAY_SKUS[plan];
      setIsPurchasing(true);

      try {
        const paymentMethods: PaymentMethodData[] = [
          {
            supportedMethods: PLAY_BILLING_METHOD,
            data: { sku },
          },
        ];

        const itemPrice = rawPricesRef.current[plan];
        const paymentDetails: PaymentDetailsInit = {
          total: {
            label: 'Ambient Premium',
            amount: itemPrice ?? { currency: 'INR', value: '0.00' },
          },
        };

        const request = new PaymentRequest(paymentMethods, paymentDetails);
        const response = await request.show();
        const details = response.details as { purchaseToken?: string } | undefined;
        const purchaseToken = details?.purchaseToken;

        if (!purchaseToken) {
          await response.complete('fail');
          const msg = 'Purchase could not be completed. Please try again.';
          setError(msg);
          return { ok: false, error: msg };
        }

        // If a verification/acknowledgment backend is configured, verify & acknowledge server-side.
        // Google Play refunds unacknowledged purchases automatically after 72 hours.
        if (VERIFY_URL) {
          let verified = false;
          try {
            const verifyRes = await fetch(VERIFY_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                packageName: 'com.ambient.clock',
                sku,
                purchaseToken,
              }),
            });
            verified = verifyRes.ok;
          } catch (verifyErr) {
            console.warn('[PlayBilling] verification request failed:', verifyErr);
          }
          if (!verified) {
            await response.complete('fail');
            const msg = 'Purchase verification failed. Please contact support if you were charged.';
            setError(msg);
            return { ok: false, error: msg };
          }
        }

        await response.complete('success');
        return { ok: true, purchaseToken };
      } catch (err) {
        const message =
          err instanceof Error && err.name === 'AbortError'
            ? 'Purchase cancelled.'
            : 'Unable to complete Google Play purchase. Please try again.';
        setError(message);
        return { ok: false, error: message };
      } finally {
        setIsPurchasing(false);
      }
    },
    [isAvailable]
  );

  const restorePurchases = useCallback(async (): Promise<PlanId | null> => {
    setError(null);
    const service = serviceRef.current ?? (await getPlayBillingService());
    if (!service) {
      setError('Restore is only available inside the Ambient Clock Android app.');
      return null;
    }
    try {
      const purchases = await service.listPurchases();
      for (const p of purchases) {
        const plan = SKU_TO_PLAN[p.itemId];
        if (plan) return plan;
      }
      setError('No active Google Play subscription was found for this account.');
      return null;
    } catch (err) {
      console.warn('[PlayBilling] restore failed:', err);
      setError('Unable to check Google Play purchases right now.');
      return null;
    }
  }, []);

  return {
    isAvailable,
    isLoading,
    isPurchasing,
    prices,
    error,
    setError,
    purchasePlan,
    restorePurchases,
  };
}
