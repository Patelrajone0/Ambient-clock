import React, { useState, useEffect } from 'react';
import { Battery, BatteryCharging, BatteryLow } from 'lucide-react';

interface BatteryManagerLike extends EventTarget {
  level: number;
  charging: boolean;
}

interface NavigatorWithBattery extends Navigator {
  getBattery?: () => Promise<BatteryManagerLike>;
}

export const BatteryWidget: React.FC = () => {
  const [battery, setBattery] = useState<{ level: number; charging: boolean } | null>(null);

  useEffect(() => {
    if (typeof navigator === 'undefined') return;
    const nav = navigator as NavigatorWithBattery;
    if (typeof nav.getBattery !== 'function') return;

    let manager: BatteryManagerLike | null = null;
    let cancelled = false;

    const update = () => {
      if (manager && !cancelled) {
        setBattery({
          level: Math.round(manager.level * 100),
          charging: manager.charging,
        });
      }
    };

    nav
      .getBattery()
      .then(bm => {
        if (cancelled) return;
        manager = bm;
        update();
        bm.addEventListener('levelchange', update);
        bm.addEventListener('chargingchange', update);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (manager) {
        manager.removeEventListener('levelchange', update);
        manager.removeEventListener('chargingchange', update);
      }
    };
  }, []);

  if (!battery) return null;

  const Icon = battery.charging
    ? BatteryCharging
    : battery.level <= 20
    ? BatteryLow
    : Battery;

  return (
    <div
      className="widget-chip battery-widget"
      id="battery-widget"
      title={battery.charging ? 'Charging' : 'On battery'}
    >
      <Icon size={16} />
      <span>{battery.level}%</span>
    </div>
  );
};
