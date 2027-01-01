import React, { useState, useEffect } from 'react';
import { Bell } from 'lucide-react';
import { useAmbient } from '../../context/AmbientContext';
import { AnalogClock } from './AnalogClock';

function getGreeting(hour: number, userName: string): string {
  const base =
    hour >= 5 && hour < 12
      ? 'Good morning'
      : hour >= 12 && hour < 17
      ? 'Good afternoon'
      : hour >= 17 && hour < 22
      ? 'Good evening'
      : 'Good night';
  const trimmed = userName.trim();
  return trimmed ? `${base}, ${trimmed}` : base;
}

export const HeroClock: React.FC = () => {
  const { state, openModal } = useAmbient();
  const {
    is24Hour,
    showSeconds,
    showDate,
    clockStyle,
    clockScale,
    showGreeting,
    userName,
    showTitleClock,
    isNightstand,
    alarmEnabled,
    alarmTime,
  } = state;

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  let hours = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');

  let ampm = '';
  if (!is24Hour) {
    ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
  }

  const formattedHours = String(hours).padStart(is24Hour ? 2 : 1, '0');
  const timeStr = `${formattedHours}:${minutes}`;
  const dateStr = now.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  // Update browser tab title when live tab clock is enabled
  useEffect(() => {
    if (showTitleClock) {
      document.title = is24Hour ? `${timeStr} — Ambient` : `${timeStr} ${ampm} — Ambient`;
    } else {
      document.title = 'Ambient — Calm Idle-Time Clock & Background';
    }
  }, [showTitleClock, timeStr, ampm, is24Hour]);

  const showAnalog = clockStyle === 'analog' || clockStyle === 'both';
  const showDigital = clockStyle === 'digital' || clockStyle === 'both';
  const greetingText = getGreeting(now.getHours(), userName || '');

  return (
    <main
      className="clock-container"
      style={{
        transform: `scale(${clockScale || 1})`,
        transformOrigin: 'center center',
      }}
    >
      {showGreeting && (
        <div className="greeting-display" id="greeting-display">
          {greetingText}
        </div>
      )}

      {showAnalog && (
        <AnalogClock
          date={now}
          showSeconds={showSeconds && !isNightstand}
          compact={clockStyle === 'both'}
        />
      )}

      {showDigital && (
        <div
          className={`clock-display ${clockStyle === 'both' ? 'compact' : ''}`}
          id="clock-display"
          aria-label="Current Time"
        >
          <span id="clock-time">{timeStr}</span>
          {showSeconds && (
            <span id="clock-seconds" className="clock-seconds">
              {seconds}
            </span>
          )}
          {!is24Hour && (
            <span id="clock-ampm" className="clock-ampm">
              {ampm}
            </span>
          )}
        </div>
      )}

      {showDate && (
        <div className="date-display" id="date-display">
          {dateStr}
        </div>
      )}

      {alarmEnabled && alarmTime && (
        <button
          type="button"
          className="alarm-armed-pill"
          id="alarm-armed-pill"
          onClick={() => openModal('settings')}
          title="Alarm active while app stays open — click to edit"
        >
          <Bell size={13} />
          <span>{alarmTime}</span>
        </button>
      )}
    </main>
  );
};
