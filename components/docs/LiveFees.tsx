'use client';

import { useEffect, useState } from 'react';
import { gateway, GatewayStatus } from '@/lib/gateway';

// What's live today, used until the settings load (or if they can't).
const FALLBACK: GatewayStatus = {
  flutterwave_enabled: false, paystack_enabled: true, stripe_enabled: true,
  platform_fee_percentage: 4.5, platform_flat_fee: 100, donation_fee_percentage: 4.5,
  stripe_fee_percentage: 6, stripe_fee_flat_usd: 0.3, stripe_platform_share_percentage: 3.1,
};

const num = (n: number | undefined) => Number((n ?? 0).toFixed(2)).toString();

/** The service charges straight from Admin settings, so the docs never go stale. */
export function LiveFees() {
  const [info, setInfo] = useState<GatewayStatus>(FALLBACK);

  useEffect(() => {
    gateway.status().then((s) => setInfo({ ...FALLBACK, ...s })).catch(() => {});
  }, []);

  const rows = [
    { label: 'Naira tickets (Paystack)', value: `${num(info.platform_fee_percentage)}% + ₦${num(info.platform_flat_fee)}`, note: 'Per order. Free tickets carry no charge.' },
    {
      label: 'Dollar card payments (Stripe)',
      value: `${num(info.stripe_fee_percentage)}% + $${num(info.stripe_fee_flat_usd)}`,
      note: `Includes Stripe's card processing; Spotlighticket's part is ${num(info.stripe_platform_share_percentage)}%.`,
    },
    { label: 'Donations', value: `${num(info.donation_fee_percentage)}%`, note: 'Taken from the donated amount. Donors pay exactly what they enter.' },
  ];

  return (
    <div className="grid sm:grid-cols-3 gap-4 not-prose">
      {rows.map((r) => (
        <div key={r.label} className="glass rounded-2xl p-5">
          <p className="text-sm text-muted-foreground">{r.label}</p>
          <p className="font-display font-bold text-2xl mt-1 text-gradient">{r.value}</p>
          <p className="text-xs text-muted-foreground mt-2">{r.note}</p>
        </div>
      ))}
    </div>
  );
}
