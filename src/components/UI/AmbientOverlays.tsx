import React, { useEffect, useRef, useState } from 'react';
import { BellRing } from 'lucide-react';
import { useAmbient } from '../../context/AmbientContext';
import { useSoundEngine } from '../../hooks/useSoundEngine';

export const AmbientOverlays: React.FC = () => {
  const { state } = useAmbient();
  const { brightness, hourlyChime, alarmEnabled, alarmTime, soundVolume } = state;

  // Pass 'off' so we reuse only the chime helpers without spawning a duplicate ambient noise node.
  const { playHourlyChime, playAlarmChime } = useSoundEngine('off', soundVolume);

  const [alarmRinging, setAlarmRinging] = useState(false);
  const [snoozeTarget, setSnoozeTarget] = useState<string | null>(null);
  const lastHourlyKeyRef = useRef<string>('');
  const lastAlarmKeyRef = useRef<string>('');
  const alarmRepeatRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Watch hourly chime & bedside alarm
  useEffect(() => {
    if (!hourlyChime && !alarmEnabled && !snoozeTarget) return;

    const tick = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const ss = now.getSeconds();
      const hhmm = `${hh}:${mm}`;
      const dayKey = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}-${hhmm}`;

      if (hourlyChime && mm === '00' && ss <= 2 && lastHourlyKeyRef.current !== dayKey) {
        lastHourlyKeyRef.current = dayKey;
        playHourlyChime();
      }

      if (snoozeTarget && hhmm === snoozeTarget && ss <= 5 && lastAlarmKeyRef.current !== `snooze-${dayKey}`) {
        lastAlarmKeyRef.current = `snooze-${dayKey}`;
        setSnoozeTarget(null);
        setAlarmRinging(true);
        return;
      }

      if (alarmEnabled && alarmTime && hhmm === alarmTime && ss <= 5 && lastAlarmKeyRef.current !== dayKey) {
        lastAlarmKeyRef.current = dayKey;
        setAlarmRinging(true);
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [hourlyChime, alarmEnabled, alarmTime, snoozeTarget, playHourlyChime]);

  // Repeat gentle chime while alarm banner is ringing
  useEffect(() => {
    if (!alarmRinging) {
      if (alarmRepeatRef.current) {
        clearInterval(alarmRepeatRef.current);
        alarmRepeatRef.current = null;
      }
      return;
    }

    playAlarmChime();
    alarmRepeatRef.current = setInterval(() => {
      playAlarmChime();
    }, 3200);

    return () => {
      if (alarmRepeatRef.current) {
        clearInterval(alarmRepeatRef.current);
        alarmRepeatRef.current = null;
      }
    };
  }, [alarmRinging, playAlarmChime]);

  const handleDismiss = () => {
    setAlarmRinging(false);
    setSnoozeTarget(null);
  };

  const handleSnooze = () => {
    const snoozeDate = new Date(Date.now() + 5 * 60 * 1000);
    const hh = String(snoozeDate.getHours()).padStart(2, '0');
    const mm = String(snoozeDate.getMinutes()).padStart(2, '0');
    setSnoozeTarget(`${hh}:${mm}`);
    setAlarmRinging(false);
  };

  const clampedBrightness = Math.min(Math.max(brightness ?? 100, 15), 100);
  const dimOpacity = (100 - clampedBrightness) / 100;

  return (
    <>
      {dimOpacity > 0 && (
        <div
          className="ambient-dimmer-overlay"
          id="ambient-dimmer-overlay"
          style={{ opacity: dimOpacity }}
          aria-hidden="true"
        />
      )}

      {alarmRinging && (
        <div className="alarm-ringing-banner" id="alarm-ringing-banner" role="alert">
          <BellRing size={20} />
          <span className="alarm-ringing-title">Alarm · {alarmTime}</span>
          <button type="button" className="action-btn secondary-btn" onClick={handleSnooze}>
            Snooze 5m
          </button>
          <button type="button" className="action-btn" onClick={handleDismiss}>
            Dismiss
          </button>
        </div>
      )}
    </>
  );
};
