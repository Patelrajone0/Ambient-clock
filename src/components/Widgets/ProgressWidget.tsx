import React, { useEffect, useState } from 'react';
import { useAmbient } from '../../context/AmbientContext';
import { ProgressScope } from '../../types';

function computeProgress(now: Date, scope: ProgressScope): { label: string; pct: number } {
  if (scope === 'week') {
    const start = new Date(now);
    const dayOffset = (now.getDay() + 6) % 7; // Monday = 0
    start.setDate(now.getDate() - dayOffset);
    start.setHours(0, 0, 0, 0);
    const elapsed = now.getTime() - start.getTime();
    const total = 7 * 24 * 60 * 60 * 1000;
    return { label: 'Week', pct: Math.min(100, Math.max(0, (elapsed / total) * 100)) };
  }
  if (scope === 'year') {
    const start = new Date(now.getFullYear(), 0, 1);
    const end = new Date(now.getFullYear() + 1, 0, 1);
    const pct = ((now.getTime() - start.getTime()) / (end.getTime() - start.getTime())) * 100;
    return { label: String(now.getFullYear()), pct: Math.min(100, Math.max(0, pct)) };
  }
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const elapsed = now.getTime() - start.getTime();
  const total = 24 * 60 * 60 * 1000;
  return { label: 'Today', pct: Math.min(100, Math.max(0, (elapsed / total) * 100)) };
}

export const ProgressWidget: React.FC = () => {
  const { state, updateState } = useAmbient();
  const scope = state.progressScope || 'day';
  const [info, setInfo] = useState(() => computeProgress(new Date(), scope));

  useEffect(() => {
    const update = () => setInfo(computeProgress(new Date(), scope));
    update();
    const interval = setInterval(update, 60000);
    return () => clearInterval(interval);
  }, [scope]);

  const cycleScope = () => {
    const order: ProgressScope[] = ['day', 'week', 'year'];
    const next = order[(order.indexOf(scope) + 1) % order.length];
    updateState({ progressScope: next });
  };

  const formatted = info.pct.toFixed(scope === 'year' ? 1 : 0);

  return (
    <div
      className="widget-chip progress-widget"
      id="progress-widget"
      onClick={cycleScope}
      title="Click to cycle Today / Week / Year progress"
    >
      <div className="progress-widget-header">
        <span>{info.label}</span>
        <span className="progress-widget-pct">{formatted}%</span>
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${info.pct}%` }} />
      </div>
    </div>
  );
};
