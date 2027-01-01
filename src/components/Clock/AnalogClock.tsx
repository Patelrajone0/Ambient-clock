import React from 'react';

interface AnalogClockProps {
  date: Date;
  showSeconds: boolean;
  compact?: boolean;
}

const HOUR_TICKS = Array.from({ length: 12 }, (_, i) => i);

export const AnalogClock: React.FC<AnalogClockProps> = ({ date, showSeconds, compact = false }) => {
  const seconds = date.getSeconds() + date.getMilliseconds() / 1000;
  const minutes = date.getMinutes() + seconds / 60;
  const hours = (date.getHours() % 12) + minutes / 60;

  const hourAngle = hours * 30;
  const minuteAngle = minutes * 6;
  const secondAngle = seconds * 6;

  return (
    <svg
      className={`analog-clock-svg ${compact ? 'compact' : ''}`}
      viewBox="0 0 200 200"
      role="img"
      aria-label="Analog Clock"
    >
      {/* Outer dial ring */}
      <circle className="analog-dial-ring" cx="100" cy="100" r="92" strokeWidth="2.5" />

      {/* Hour markers */}
      {HOUR_TICKS.map(i => {
        const isMajor = i % 3 === 0;
        return (
          <line
            key={i}
            className={isMajor ? 'analog-tick-major' : 'analog-tick'}
            x1="100"
            y1={isMajor ? '16' : '19'}
            x2="100"
            y2={isMajor ? '28' : '25'}
            strokeWidth={isMajor ? '2.8' : '1.6'}
            strokeLinecap="round"
            transform={`rotate(${i * 30} 100 100)`}
          />
        );
      })}

      {/* Hour hand */}
      <line
        className="analog-hand-hour"
        x1="100"
        y1="100"
        x2="100"
        y2="54"
        strokeWidth="5.2"
        transform={`rotate(${hourAngle} 100 100)`}
      />

      {/* Minute hand */}
      <line
        className="analog-hand-minute"
        x1="100"
        y1="100"
        x2="100"
        y2="34"
        strokeWidth="3.6"
        transform={`rotate(${minuteAngle} 100 100)`}
      />

      {/* Second hand */}
      {showSeconds && (
        <line
          className="analog-hand-second"
          x1="100"
          y1="114"
          x2="100"
          y2="24"
          strokeWidth="1.6"
          transform={`rotate(${secondAngle} 100 100)`}
        />
      )}

      {/* Center pivot */}
      <circle className="analog-center-dot" cx="100" cy="100" r="4.5" strokeWidth="2" />
    </svg>
  );
};
