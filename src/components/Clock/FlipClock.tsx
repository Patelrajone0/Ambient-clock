import React, { useEffect, useState } from 'react';

interface FlipDigitProps {
  value: string;
  small?: boolean;
  badge?: string;
}

const FlipDigit: React.FC<FlipDigitProps> = ({ value, small = false, badge }) => {
  const [flipping, setFlipping] = useState(false);

  useEffect(() => {
    setFlipping(true);
    const t = setTimeout(() => setFlipping(false), 360);
    return () => clearTimeout(t);
  }, [value]);

  return (
    <div className={`flip-card ${small ? 'small' : ''} ${flipping ? 'flipping' : ''}`}>
      <span>{value}</span>
      {badge && <span className="flip-ampm-badge">{badge}</span>}
    </div>
  );
};

interface FlipClockProps {
  hoursStr: string;
  minutesStr: string;
  secondsStr: string;
  ampm: string;
  showSeconds: boolean;
  blinkColon: boolean;
}

export const FlipClock: React.FC<FlipClockProps> = ({
  hoursStr,
  minutesStr,
  secondsStr,
  ampm,
  showSeconds,
  blinkColon,
}) => {
  const paddedHours = hoursStr.padStart(2, '0');

  return (
    <div className="flip-clock-display" id="flip-clock-display" aria-label="Current Time">
      <div className="flip-unit-group">
        <FlipDigit value={paddedHours[0]} badge={ampm || undefined} />
        <FlipDigit value={paddedHours[1]} />
      </div>

      <span className={`flip-separator clock-colon ${blinkColon ? 'blink' : ''}`}>:</span>

      <div className="flip-unit-group">
        <FlipDigit value={minutesStr[0]} />
        <FlipDigit value={minutesStr[1]} />
      </div>

      {showSeconds && (
        <div className="flip-unit-group">
          <FlipDigit value={secondsStr[0]} small />
          <FlipDigit value={secondsStr[1]} small />
        </div>
      )}
    </div>
  );
};
