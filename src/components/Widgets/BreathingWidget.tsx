import React, { useState, useEffect } from 'react';
import { useAmbient } from '../../context/AmbientContext';
import { BreathingPattern } from '../../types';

interface Phase {
  label: string;
  seconds: number;
  scale: number;
}

const PATTERNS: Record<BreathingPattern, { name: string; phases: Phase[] }> = {
  box: {
    name: '4-4-4-4',
    phases: [
      { label: 'Inhale', seconds: 4, scale: 1.35 },
      { label: 'Hold', seconds: 4, scale: 1.35 },
      { label: 'Exhale', seconds: 4, scale: 0.72 },
      { label: 'Hold', seconds: 4, scale: 0.72 },
    ],
  },
  relax: {
    name: '4-7-8',
    phases: [
      { label: 'Inhale', seconds: 4, scale: 1.35 },
      { label: 'Hold', seconds: 7, scale: 1.35 },
      { label: 'Exhale', seconds: 8, scale: 0.72 },
    ],
  },
};

export const BreathingWidget: React.FC = () => {
  const { state, updateState } = useAmbient();
  const pattern = PATTERNS[state.breathingPattern || 'box'];

  const [isRunning, setIsRunning] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(pattern.phases[0].seconds);

  useEffect(() => {
    setPhaseIdx(0);
    setSecondsLeft(pattern.phases[0].seconds);
  }, [state.breathingPattern, pattern.phases]);

  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => {
      setSecondsLeft(prev => {
        if (prev > 1) return prev - 1;
        setPhaseIdx(current => {
          const next = (current + 1) % pattern.phases.length;
          return next;
        });
        return 0;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isRunning, pattern.phases.length]);

  useEffect(() => {
    if (isRunning && secondsLeft === 0) {
      setSecondsLeft(pattern.phases[phaseIdx].seconds);
    }
  }, [isRunning, phaseIdx, secondsLeft, pattern.phases]);

  const currentPhase = pattern.phases[phaseIdx] ?? pattern.phases[0];
  const togglePattern = () => {
    const next: BreathingPattern = state.breathingPattern === 'relax' ? 'box' : 'relax';
    updateState({ breathingPattern: next });
  };

  return (
    <div className="widget-chip breathing-widget" id="breathing-widget">
      <div
        className="breathing-orb"
        style={{
          transform: `scale(${isRunning ? currentPhase.scale : 0.9})`,
          transitionDuration: `${isRunning ? Math.min(currentPhase.seconds, 4) : 0.5}s`,
        }}
      />
      <span className="breathing-phase-label">
        {isRunning ? `${currentPhase.label} · ${secondsLeft}s` : `Breathe (${pattern.name})`}
      </span>
      <button
        type="button"
        className="pomodoro-btn"
        id="breathing-toggle-btn"
        onClick={() => {
          if (!isRunning) {
            setPhaseIdx(0);
            setSecondsLeft(pattern.phases[0].seconds);
          }
          setIsRunning(r => !r);
        }}
      >
        {isRunning ? 'Pause' : 'Start'}
      </button>
      <button
        type="button"
        className="pomodoro-btn"
        id="breathing-pattern-btn"
        title="Switch between 4-4-4-4 Box and 4-7-8 Relaxing breath"
        onClick={togglePattern}
      >
        {pattern.name}
      </button>
    </div>
  );
};
