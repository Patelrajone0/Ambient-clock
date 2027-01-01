import React, { useState, useEffect } from 'react';
import { Bell } from 'lucide-react';
import { useAmbient } from '../../context/AmbientContext';
import { DateFormatMode } from '../../types';
import { AnalogClock } from './AnalogClock';
import { FlipClock } from './FlipClock';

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

function formatDate(date: Date, mode: DateFormatMode): string {
  switch (mode) {
    case 'short':
      return date.toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
    case 'iso':
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
        date.getDate()
      ).padStart(2, '0')}`;
    case 'numeric':
      return date.toLocaleDateString();
    default:
      return date.toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
  }
}

export const HeroClock: React.FC = () => {
  const { state, openModal, toggleFullscreen } = useAmbient();
  const {
    is24Hour,
    showSeconds,
    showDate,
    dateFormat,
    blinkColon,
    pixelShift,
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
  const [shift, setShift] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Gentle OLED anti-burn-in pixel shift every 60s when enabled
  useEffect(() => {
    if (!pixelShift) {
      setShift({ x: 0, y: 0 });
      return;
    }
    const shiftTimer = setInterval(() => {
      setShift({
        x: Math.round((Math.random() - 0.5) * 8),
        y: Math.round((Math.random() - 0.5) * 8),
      });
    }, 60000);
    return () => clearInterval(shiftTimer);
  }, [pixelShift]);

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
  const dateStr = formatDate(now, dateFormat || 'long');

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
  const showFlip = clockStyle === 'flip';
  const greetingText = getGreeting(now.getHours(), userName || '');

  return (
    <main
      className="clock-container"
      onDoubleClick={toggleFullscreen}
      style={{
        transform: `translate(${shift.x}px, ${shift.y}px) scale(${clockScale || 1})`,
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

      {showFlip && (
        <FlipClock
          hoursStr={formattedHours}
          minutesStr={minutes}
          secondsStr={seconds}
          ampm={ampm}
          showSeconds={showSeconds && !isNightstand}
          blinkColon={Boolean(blinkColon)}
        />
      )}

      {showDigital && (
        <div
          className={`clock-display ${clockStyle === 'both' ? 'compact' : ''}`}
          id="clock-display"
          aria-label="Current Time"
        >
          <span id="clock-time">
            {formattedHours}
            <span className={`clock-colon ${blinkColon ? 'blink' : ''}`}>:</span>
            {minutes}
          </span>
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
