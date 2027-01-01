import React, { useState, useEffect, useRef } from 'react';
import { useAmbient } from '../../context/AmbientContext';

type PomodoroMode = 'focus' | 'short' | 'long';

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const PomodoroWidget: React.FC = () => {
  const { state, openModal, playPomodoroChime, recordFocusSession } = useAmbient();
  const { pomodoroDurationSec, focusSessionsDate, focusSessionsToday } = state;

  const [mode, setMode] = useState<PomodoroMode>('focus');
  const getModeDuration = (m: PomodoroMode) => {
    if (m === 'short') return 5 * 60;
    if (m === 'long') return 15 * 60;
    return pomodoroDurationSec || 25 * 60;
  };

  const [timeLeft, setTimeLeft] = useState(() => getModeDuration('focus'));
  const [isRunning, setIsRunning] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Update timer when focus duration setting changes
  useEffect(() => {
    if (mode === 'focus') {
      setIsRunning(false);
      setTimeLeft(pomodoroDurationSec || 25 * 60);
    }
  }, [pomodoroDurationSec, mode]);

  const switchMode = (nextMode: PomodoroMode) => {
    setMode(nextMode);
    setIsRunning(false);
    setTimeLeft(getModeDuration(nextMode));
  };

  const toggleTimer = () => {
    if (isRunning) {
      setIsRunning(false);
    } else {
      if (timeLeft <= 0) {
        setTimeLeft(getModeDuration(mode));
      }
      setIsRunning(true);
    }
  };

  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(getModeDuration(mode));
  };

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev > 1) {
            return prev - 1;
          } else {
            setIsRunning(false);
            playPomodoroChime();
            if (mode === 'focus') {
              recordFocusSession((pomodoroDurationSec || 25 * 60) / 60);
            }
            return 0;
          }
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, playPomodoroChime, recordFocusSession, mode, pomodoroDurationSec]);

  const mins = String(Math.floor(timeLeft / 60)).padStart(2, '0');
  const secs = String(timeLeft % 60).padStart(2, '0');
  const sessionsCount = focusSessionsDate === getTodayKey() ? focusSessionsToday || 0 : 0;

  return (
    <div className="widget-chip pomodoro-widget" id="pomodoro-widget">
      <span>{mode === 'focus' ? '⏱️' : '☕'}</span>
      <span className="pomodoro-timer" id="pomodoro-timer">
        {mins}:{secs}
      </span>
      <div className="pomodoro-modes">
        {(['focus', 'short', 'long'] as PomodoroMode[]).map(m => (
          <button
            key={m}
            type="button"
            className={`pomodoro-mode-btn ${mode === m ? 'active' : ''}`}
            onClick={() => switchMode(m)}
          >
            {m === 'focus' ? 'F' : m === 'short' ? '5m' : '15m'}
          </button>
        ))}
      </div>
      {sessionsCount > 0 && (
        <span className="focus-streak-badge" title={`${sessionsCount} focus sessions completed today`}>
          🍅 {sessionsCount}
        </span>
      )}
      <button className="pomodoro-btn" id="pomodoro-toggle-btn" onClick={toggleTimer}>
        {isRunning ? 'Pause' : 'Start'}
      </button>
      <button className="pomodoro-btn" id="pomodoro-reset-btn" title="Reset Timer" onClick={resetTimer}>
        ↺
      </button>
      <button
        className="pomodoro-btn"
        id="pomodoro-edit-btn"
        title="Set Focus Duration"
        onClick={() => openModal('pomodoro')}
      >
        ✏️
      </button>
    </div>
  );
};
