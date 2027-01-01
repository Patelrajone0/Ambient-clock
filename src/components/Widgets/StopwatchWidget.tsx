import React, { useState, useEffect, useRef } from 'react';
import { Timer } from 'lucide-react';

function formatElapsed(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const tenths = Math.floor((ms % 1000) / 100);
  const mStr = String(mins).padStart(2, '0');
  const sStr = String(secs).padStart(2, '0');
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${mStr}:${sStr}`;
  }
  return `${mStr}:${sStr}.${tenths}`;
}

export const StopwatchWidget: React.FC = () => {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);
  const startRef = useRef<number | null>(null);
  const accumulatedRef = useRef<number>(0);

  useEffect(() => {
    if (!isRunning) return;
    startRef.current = Date.now();
    const interval = setInterval(() => {
      if (startRef.current !== null) {
        setElapsedMs(accumulatedRef.current + (Date.now() - startRef.current));
      }
    }, 100);
    return () => clearInterval(interval);
  }, [isRunning]);

  const toggle = () => {
    if (isRunning) {
      if (startRef.current !== null) {
        accumulatedRef.current += Date.now() - startRef.current;
        startRef.current = null;
      }
      setElapsedMs(accumulatedRef.current);
      setIsRunning(false);
    } else {
      setIsRunning(true);
    }
  };

  const reset = () => {
    setIsRunning(false);
    startRef.current = null;
    accumulatedRef.current = 0;
    setElapsedMs(0);
    setLaps([]);
  };

  const lap = () => {
    if (elapsedMs > 0) {
      setLaps(prev => [elapsedMs, ...prev]);
    }
  };

  return (
    <div className="widget-chip stopwatch-widget" id="stopwatch-widget">
      <Timer size={16} />
      <span className="stopwatch-timer" id="stopwatch-timer">
        {formatElapsed(elapsedMs)}
      </span>
      {laps.length > 0 && (
        <span className="stopwatch-lap" title={`Lap ${laps.length}`}>
          L{laps.length}: {formatElapsed(laps[0])}
        </span>
      )}
      <button type="button" className="pomodoro-btn" id="stopwatch-toggle-btn" onClick={toggle}>
        {isRunning ? 'Pause' : 'Start'}
      </button>
      <button
        type="button"
        className="pomodoro-btn"
        id="stopwatch-lap-btn"
        title="Record Lap"
        onClick={lap}
        disabled={elapsedMs === 0}
      >
        Lap
      </button>
      <button
        type="button"
        className="pomodoro-btn"
        id="stopwatch-reset-btn"
        title="Reset Stopwatch"
        onClick={reset}
      >
        ↺
      </button>
    </div>
  );
};
