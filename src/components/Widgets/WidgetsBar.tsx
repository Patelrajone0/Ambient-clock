import React from 'react';
import { useAmbient } from '../../context/AmbientContext';
import { QuoteWidget } from './QuoteWidget';
import { WeatherWidget } from './WeatherWidget';
import { PomodoroWidget } from './PomodoroWidget';
import { CountdownWidget } from './CountdownWidget';
import { StopwatchWidget } from './StopwatchWidget';
import { BreathingWidget } from './BreathingWidget';
import { SoundscapeWidget } from './SoundscapeWidget';
import { WorldClockWidget } from './WorldClockWidget';
import { BatteryWidget } from './BatteryWidget';

export const WidgetsBar: React.FC = () => {
  const { state } = useAmbient();
  const {
    showQuote,
    showWeather,
    showPomodoro,
    showCountdown,
    showStopwatch,
    showBreathing,
    showSoundscape,
    showWorldClock,
    showBattery,
  } = state;

  return (
    <div className="widgets-wrapper" id="widgets-wrapper">
      {showQuote && <QuoteWidget />}
      {showWeather && <WeatherWidget />}
      {showPomodoro && <PomodoroWidget />}
      {showCountdown && <CountdownWidget />}
      {showStopwatch && <StopwatchWidget />}
      {showBreathing && <BreathingWidget />}
      {showSoundscape && <SoundscapeWidget />}
      {showWorldClock && <WorldClockWidget />}
      {showBattery && <BatteryWidget />}
    </div>
  );
};
