import React, { useEffect, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { useAmbient } from '../../context/AmbientContext';

function formatRemaining(targetIso: string): string {
  if (!targetIso) return 'Set Date';
  const target = new Date(targetIso).getTime();
  if (!Number.isFinite(target)) return 'Invalid Date';
  const diffMs = target - Date.now();
  if (diffMs <= 0) return 'Arrived!';

  const totalMins = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMins / (60 * 24));
  const hours = Math.floor((totalMins % (60 * 24)) / 60);
  const mins = totalMins % 60;

  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

export const EventCountdownWidget: React.FC = () => {
  const { state, openModal } = useAmbient();
  const [label, setLabel] = useState(() => formatRemaining(state.eventDate));

  useEffect(() => {
    const update = () => setLabel(formatRemaining(state.eventDate));
    update();
    const interval = setInterval(update, 30000);
    return () => clearInterval(interval);
  }, [state.eventDate]);

  return (
    <div
      className="widget-chip event-countdown-widget"
      id="event-countdown-widget"
      onClick={() => openModal('settings')}
      style={{ cursor: 'pointer' }}
      title="Click to edit target event in Settings"
    >
      <CalendarClock size={16} />
      <span className="event-countdown-label">{state.eventTitle || 'Event'}</span>
      <span className="event-countdown-time">{label}</span>
    </div>
  );
};
